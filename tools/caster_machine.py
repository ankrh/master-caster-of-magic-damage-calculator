"""Run Caster.exe's own code under CPU emulation: the shared machine of the modern instruments.

CoM2 1.05.11 and Warlord 1.5.12.9 share one executable (`Reference docs/Caster binary/README.md`,
*The binary*, the single home of its path and md5; the md5 is checked). The PE32 image is loaded
into a 32-bit protected-mode CPU emulator (unicorn) at its image base. Pages are mapped on first
touch, so the ~800 MB `.bss` costs only what the run uses.

Windows is not emulated. Every import resolves to a stub; a stub without a handler halts the run,
naming the import. `Win` implements the handful the runtime and the game's loaders call, with their
exact stdcall argument counts. Files come from a virtual install directory holding the version's
versioned sources (`FILE_SETS`), never the user's own game install:

  * CoM2: `Reference docs/Script source/CoM2 1.05.11 base/` and
    `Unit rosters/CoM2 unit data/UNITS.INI`.
  * Warlord: the CoM2 set overlaid by `Reference docs/Script source/Warlord 1.5.12.9/` and
    `Unit rosters/Warlord mod unit data/UNITS.INI`. A base file Warlord does not ship (such as
    `DISPEL.CAS`) is therefore served from the base set.

A machine may be booted with a stated script set: named `.CAS` files of the install replaced by
stated bytes before `GameInitialize` loads them (`game_files`' `scripts`), so the game itself
loads the replacements (`tools/caster_scripts.py` makes them).

Startup runs the program entry through `@Sysinit@@InitExe`, skipping the initialization of every
`@Vcl@` unit at `@System@InitUnits`' call site (no window, device context or screen exists), then
`@Init@GameInitialize`, which reads every INI and `.CAS` file the game loads. A machine after
startup can be snapshotted and restored, so a run pays the startup once. `boot_cached` keeps the
post-startup machine on disk, outside the repository: $CASTER_MACHINE_CACHE, else
~/.cache/caster-machine. An entry is keyed by the version, the executable's md5, this file and
every file of the version's virtual install, replacements included, so a change to any of them
boots afresh.

Known limits: no structured exception dispatch (`RaiseException` halts), no threads, and a run
that reaches GUI, sound or rendering code halts at its first import.
"""
import array
import collections
import hashlib
import os
import pickle
import struct
import sys
import time
import zlib

import pefile
from unicorn import (Uc, UcError, UC_ARCH_X86, UC_MODE_32, UC_PROT_ALL, UC_HOOK_CODE, UC_HOOK_INTR,
                     UC_HOOK_MEM_READ_UNMAPPED, UC_HOOK_MEM_WRITE_UNMAPPED, UC_HOOK_MEM_FETCH_UNMAPPED)
from unicorn.x86_const import (UC_X86_REG_EAX, UC_X86_REG_ECX, UC_X86_REG_EDX, UC_X86_REG_EBP,
                               UC_X86_REG_ESI, UC_X86_REG_ESP, UC_X86_REG_EIP, UC_X86_REG_GDTR,
                               UC_X86_REG_SS, UC_X86_REG_DS, UC_X86_REG_ES, UC_X86_REG_FS)

TOOLS = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(TOOLS)
sys.path.insert(0, TOOLS)
from scan_caster_binary import Caster  # noqa: E402

README = os.path.join(ROOT, 'Reference docs', 'Caster binary', 'README.md')
SCRIPT_SOURCE = os.path.join(ROOT, 'Reference docs', 'Script source')
ROSTERS = os.path.join(ROOT, 'Unit rosters')

# The virtual install: each version's sources, later entries overriding earlier ones.
FILE_SETS = {
    'com2_1.05.11': [
        os.path.join(SCRIPT_SOURCE, 'CoM2 1.05.11 base'),
        os.path.join(ROSTERS, 'CoM2 unit data', 'UNITS.INI'),
    ],
    'com2_warlord_1.5.12.9': [
        os.path.join(SCRIPT_SOURCE, 'CoM2 1.05.11 base'),
        os.path.join(ROSTERS, 'CoM2 unit data', 'UNITS.INI'),
        os.path.join(SCRIPT_SOURCE, 'Warlord 1.5.12.9'),
        os.path.join(ROSTERS, 'Warlord mod unit data', 'UNITS.INI'),
    ],
}
GAME_DIR = 'C:\\Caster'

PAGE = 0x10000
STUB_BASE = 0x7FF00000
SENTINEL = 0x7FFE0000
STACK_TOP = 0x7FD00000
STACK_SIZE = 0x00400000
TEB = 0x7FE00000
GDT = 0x7FE10000
HEAP_BASE = 0x40000000
FAKE_MODULE = 0x400000

# Startup addresses (TD32 names from scan_caster_binary.py).
ENTRY = 0x6EF2B4                 # program entry
AFTER_INITEXE = 0x6EF2C4         # return from @Sysinit@@InitExe (call at 0x6EF2BF)
INITUNITS_CALL = 0x408742        # @System@InitUnits: `call esi`, one unit's initialization
INITUNITS_NEXT = 0x408744        # the instruction after it
GAME_INITIALIZE = '@Init@GameInitialize'


class Halt(Exception):
    pass


def identity():
    """(path, md5) of Caster.exe from the README's identity table."""
    row = {}
    for line in open(README, encoding='utf-8'):
        cells = [c.strip().strip('`') for c in line.split('|')]
        if len(cells) > 3 and cells[1] in ('Path', 'md5'):
            row[cells[1]] = cells[2]
    if set(row) != {'Path', 'md5'}:
        raise SystemExit(f'{README}: no Path/md5 rows in the identity table')
    return row['Path'], row['md5']


class Symbols:
    """Address -> `procedure+offset` from the executable's TD32 symbols, and its typed constants."""

    def __init__(self, path):
        c = Caster(path)
        self.procs = c.procs
        self.consts = {}
        for name, value in c.consts:
            self.consts.setdefault(name, value)
        self.rows = sorted((va, plen, name) for name, (va, _fo, plen, _mod) in c.procs.items())
        self.starts = [r[0] for r in self.rows]

    def addr(self, name):
        return self.procs[name][0]

    def name(self, a):
        import bisect
        i = bisect.bisect_right(self.starts, a) - 1
        if i >= 0 and self.rows[i][0] <= a < self.rows[i][0] + self.rows[i][1]:
            return '%s+%#x' % (self.rows[i][2], a - self.rows[i][0])
        return '%#x' % a


class Machine:
    """The image, its memory, the import stubs, a stack and a TEB, and register-convention calls."""

    def __init__(self, path=None):
        default, md5 = identity()
        path = path or default
        data = open(path, 'rb').read()
        if hashlib.md5(data).hexdigest() != md5:
            raise SystemExit(f'{path}: md5 is not the README identity table\'s {md5}')
        self.path = path
        self.sym = Symbols(path)
        # Only the imports and TLS are read; a full parse costs about a second per process.
        self.pe = pefile.PE(data=data, fast_load=True)
        self.pe.parse_data_directories(directories=[
            pefile.DIRECTORY_ENTRY['IMAGE_DIRECTORY_ENTRY_IMPORT'],
            pefile.DIRECTORY_ENTRY['IMAGE_DIRECTORY_ENTRY_TLS']])
        self.base = self.pe.OPTIONAL_HEADER.ImageBase
        self.image_end = self.base + self.pe.OPTIONAL_HEADER.SizeOfImage
        self.text_end = self.base + max(s.VirtualAddress + s.Misc_VirtualSize for s in self.pe.sections
                                        if s.Characteristics & 0x20000000)
        self.secs = [(self.base + s.VirtualAddress, s.get_data()) for s in self.pe.sections]
        self.uc = Uc(UC_ARCH_X86, UC_MODE_32)
        self.mapped = set()
        self.heap = HEAP_BASE
        self.imports = {}
        self.handlers = {}
        self.calls = collections.Counter()
        self.halt = None
        self._map(self.base)
        self.uc.mem_write(self.base, bytes(self.pe.header[:PAGE]))
        self._stubs()
        self._stack_and_fs()
        self.uc.hook_add(UC_HOOK_MEM_READ_UNMAPPED | UC_HOOK_MEM_WRITE_UNMAPPED |
                         UC_HOOK_MEM_FETCH_UNMAPPED, self._lazy)
        self.uc.hook_add(UC_HOOK_CODE, self._stub_hit, begin=STUB_BASE, end=STUB_BASE + PAGE - 1)
        self.uc.hook_add(UC_HOOK_INTR, self._intr)

    # Memory --------------------------------------------------------------
    def _map(self, page):
        if page in self.mapped:
            return
        self.uc.mem_map(page, PAGE, UC_PROT_ALL)
        self.mapped.add(page)
        if self.base <= page < self.image_end:
            self.uc.mem_write(page, self._initial(page))

    def _initial(self, page):
        """A page's contents when first mapped: the image's section bytes, else zeros."""
        b = bytearray(PAGE)
        if self.base <= page < self.image_end:
            for va, raw in self.secs:
                lo, hi = max(va, page), min(va + len(raw), page + PAGE)
                if lo < hi:
                    b[lo - page:hi - page] = raw[lo - va:hi - va]
        return bytes(b)

    def _lazy(self, uc, access, addr, size, value, user):
        if addr < PAGE or addr >= 0x80000000:
            self.halt = 'unmapped access %#x (access %d) at %s' % (
                addr, access, self.sym.name(uc.reg_read(UC_X86_REG_EIP)))
            return False
        self._map(addr & ~(PAGE - 1))
        self._map((addr + size - 1) & ~(PAGE - 1))
        return True

    def read(self, addr, n):
        for p in range(addr & ~(PAGE - 1), addr + n, PAGE):
            self._map(p)
        return bytes(self.uc.mem_read(addr, n))

    def write(self, addr, b):
        for p in range(addr & ~(PAGE - 1), addr + len(b), PAGE):
            self._map(p)
        self.uc.mem_write(addr, bytes(b))

    def u32(self, addr):
        return struct.unpack('<I', self.read(addr, 4))[0]

    def i32(self, addr):
        return struct.unpack('<i', self.read(addr, 4))[0]

    def w32(self, addr, v):
        self.write(addr, struct.pack('<I', v & 0xFFFFFFFF))

    def alloc(self, n):
        a = self.heap
        self.heap = (self.heap + max(n, 1) + 0xFFF) & ~0xFFF
        return a

    def snapshot(self):
        """Every mapped page and the CPU context; `restore` returns the machine to it."""
        return ({p: bytes(self.uc.mem_read(p, PAGE)) for p in self.mapped},
                self.uc.context_save(), self.heap)

    def restore(self, snap):
        pages, ctx, heap = snap
        # A page first mapped after the snapshot returns to what mapping it wrote.
        for p in self.mapped - set(pages):
            self.uc.mem_write(p, self._initial(p))
        for p, b in pages.items():
            self.uc.mem_write(p, b)
        self.uc.context_restore(ctx)
        self.heap = heap

    # Imports -------------------------------------------------------------
    def _stubs(self):
        self._map(STUB_BASE)
        self.uc.mem_write(STUB_BASE, b'\xC3' * PAGE)
        i = 0
        for d in self.pe.DIRECTORY_ENTRY_IMPORT:
            for imp in d.imports:
                name = '%s!%s' % (d.dll.decode().lower(), (imp.name or b'#%d' % imp.ordinal).decode())
                self.imports[STUB_BASE + 4 * i] = name
                self.write(imp.address, struct.pack('<I', STUB_BASE + 4 * i))
                i += 1
        self.next_stub = STUB_BASE + 4 * i

    def add_stub(self, name, handler):
        """A stub address for a procedure the game resolves at run time (GetProcAddress)."""
        a = self.next_stub
        self.next_stub += 4
        self.imports[a] = name
        self.handlers[name] = handler
        return a

    def _stub_hit(self, uc, addr, size, user):
        name = self.imports.get(addr)
        self.calls[name] += 1
        h = self.handlers.get(name)
        if h is None:
            self.halt = 'unimplemented import %s (return to %s)' % (
                name, self.sym.name(self.u32(uc.reg_read(UC_X86_REG_ESP))))
            uc.emu_stop()
            return
        ret, nargs = h(self)
        esp = uc.reg_read(UC_X86_REG_ESP)
        retaddr = self.u32(esp)
        uc.reg_write(UC_X86_REG_EAX, ret & 0xFFFFFFFF)
        uc.reg_write(UC_X86_REG_ESP, esp + 4 + 4 * nargs)
        uc.reg_write(UC_X86_REG_EIP, retaddr)

    def hook_code(self, begin, callback, end=None):
        """A code hook on [begin, end], effective even where that code already ran: unicorn keeps
        translated blocks, and a hook added after a block was translated does not fire in it until
        the cached block is dropped."""
        end = begin if end is None else end
        h = self.uc.hook_add(UC_HOOK_CODE, callback, begin=begin, end=end)
        self.uc.ctl_remove_cache(begin, end + 1)
        return h

    def arg(self, k):
        """The k-th stdcall argument of the import being handled."""
        return self.u32(self.uc.reg_read(UC_X86_REG_ESP) + 4 + 4 * k)

    def args(self, n):
        """The first `n` stdcall arguments of the import being handled."""
        return struct.unpack(f'<{n}I', self.read(self.uc.reg_read(UC_X86_REG_ESP) + 4, 4 * n))

    def _intr(self, uc, intno, user):
        self.halt = 'interrupt %d at %s' % (intno, self.sym.name(uc.reg_read(UC_X86_REG_EIP)))
        uc.emu_stop()

    # Stack, TEB, TLS, segments --------------------------------------------
    def _stack_and_fs(self):
        uc = self.uc
        for a in list(range(STACK_TOP - STACK_SIZE, STACK_TOP, PAGE)) + [TEB, GDT, SENTINEL]:
            self._map(a)
        tls = TEB + 0x1000
        # TEB: end of the SEH chain, stack bounds, self pointer, TLS array.
        uc.mem_write(TEB, struct.pack('<III', 0xFFFFFFFF, STACK_TOP, STACK_TOP - STACK_SIZE))
        uc.mem_write(TEB + 0x18, struct.pack('<I', TEB))
        uc.mem_write(TEB + 0x2C, struct.pack('<I', tls))
        # Static TLS (Delphi threadvars such as InOutRes): the template in a block at slot 0.
        td = self.pe.DIRECTORY_ENTRY_TLS.struct
        n = td.EndAddressOfRawData - td.StartAddressOfRawData
        tmpl = self.read(td.StartAddressOfRawData, n) if n > 0 else b''
        block = TEB + 0x2000
        uc.mem_write(block, tmpl + bytes(td.SizeOfZeroFill + 0x1000))
        self.w32(td.AddressOfIndex, 0)
        uc.mem_write(tls, struct.pack('<I', block))

        def desc(base, limit, access, flags):
            return struct.pack('<HHBBBB', limit & 0xFFFF, base & 0xFFFF, (base >> 16) & 0xFF,
                               access, ((limit >> 16) & 0xF) | (flags << 4), (base >> 24) & 0xFF)
        # Null, flat code, flat data, FS at the TEB, flat stack.
        gdt = bytes(8) + desc(0, 0xFFFFF, 0x9A, 0xC) + desc(0, 0xFFFFF, 0x92, 0xC) + \
            desc(TEB, 0xFFF, 0x92, 0x4) + desc(0, 0xFFFFF, 0x92, 0xC)
        uc.mem_write(GDT, gdt)
        uc.reg_write(UC_X86_REG_GDTR, (0, GDT, len(gdt) - 1, 0))
        uc.reg_write(UC_X86_REG_SS, 4 << 3)
        uc.reg_write(UC_X86_REG_DS, 2 << 3)
        uc.reg_write(UC_X86_REG_ES, 2 << 3)
        uc.reg_write(UC_X86_REG_FS, 3 << 3)

    # Running ---------------------------------------------------------------
    def backtrace(self, depth=0x400):
        """Code addresses on the stack, nearest first: a heuristic call chain for halts."""
        esp = self.uc.reg_read(UC_X86_REG_ESP)
        out = []
        for k in range(0, depth, 4):
            v = self.u32(esp + k)
            if self.base < v < self.text_end:
                out.append(self.sym.name(v))
        return out

    def _run(self, start, until, limit):
        self.halt = None
        try:
            self.uc.emu_start(start, until, count=limit)
        except UcError as e:
            if self.halt is None:
                self.halt = '%s at %s' % (e, self.sym.name(self.uc.reg_read(UC_X86_REG_EIP)))
        if self.halt:
            raise Halt(self.halt + '\n  stack: ' + ' <- '.join(self.backtrace()[:14]))
        eip = self.uc.reg_read(UC_X86_REG_EIP)
        if eip != until:
            raise Halt('stopped at %s before %#x' % (self.sym.name(eip), until))

    def call(self, addr, eax=0, edx=0, ecx=0, stack=(), limit=0):
        """Call `addr` (an address or a TD32 name) with Delphi's register convention.

        EAX, EDX, ECX carry the first three arguments; `stack` holds the rest in declaration
        order (pushed left to right). Returns EAX."""
        if isinstance(addr, str):
            addr = self.sym.addr(addr)
        uc = self.uc
        esp = STACK_TOP - 0x100
        for v in stack:
            esp -= 4
            self.w32(esp, v)
        esp -= 4
        self.w32(esp, SENTINEL)
        uc.reg_write(UC_X86_REG_ESP, esp)
        uc.reg_write(UC_X86_REG_EBP, 0)
        uc.reg_write(UC_X86_REG_EAX, eax & 0xFFFFFFFF)
        uc.reg_write(UC_X86_REG_EDX, edx & 0xFFFFFFFF)
        uc.reg_write(UC_X86_REG_ECX, ecx & 0xFFFFFFFF)
        self._run(addr, SENTINEL, limit)
        return uc.reg_read(UC_X86_REG_EAX)


# Win32 ------------------------------------------------------------------------------------------

def wstr(m, a, maxlen=4096):
    """The UTF-16 string at `a`, up to its first zero unit or `maxlen` units, each unit one
    character (a surrogate is not paired). It reads, and so maps, the whole `maxlen` span."""
    if not a:
        return None
    b = m.read(a, maxlen * 2)
    k = b.find(b'\0\0')
    while k >= 0 and k % 2:
        k = b.find(b'\0\0', k + 1)
    units = array.array('H', b[:len(b) if k < 0 else k])
    if sys.byteorder != 'little':
        units.byteswap()
    return ''.join(map(chr, units))


def astr(m, a, maxlen=4096):
    b = m.read(a, maxlen)
    return b[:b.index(0)].decode('latin1')


def put_wstr(m, a, s):
    m.write(a, s.encode('utf-16-le') + b'\0\0')


def parse_ini(text):
    """Sections and keys, lower-cased; the first of duplicate keys wins, as the profile API's."""
    out, sec = {}, None
    for line in text.splitlines():
        s = line.strip()
        if not s or s.startswith(';'):
            continue
        if s.startswith('[') and ']' in s:
            sec = s[1:s.index(']')].strip().lower()
            out.setdefault(sec, {})
        elif '=' in s and sec is not None:
            k, v = s.split('=', 1)
            out[sec].setdefault(k.strip().lower(), v.strip())
    return out


def resolve(path):
    """A virtual-directory key: lower case, one separator (the game joins `dir + '\\data\\'`)."""
    p = path.replace('/', '\\').lower()
    while '\\\\' in p:
        p = p.replace('\\\\', '\\')
    return p


# Procedures the runtime resolves with GetProcAddress: (stdcall argument count, return value).
DYNAMIC = {
    'GetUserPreferredUILanguages': (4, 0), 'GetThreadPreferredUILanguages': (4, 0),
    'SetThreadPreferredUILanguages': (3, 0), 'GetSystemPreferredUILanguages': (4, 0),
    'GetThreadUILanguage': (0, 0x409), 'GetNativeSystemInfo': (1, 0), 'GetProductInfo': (5, 0),
    'InitializeConditionVariable': (1, 0), 'GetTickCount64': (0, 1000),
}

# Imports answered with a constant: name -> (stdcall argument count, return value).
CONSTANT = {
    'kernel32.dll': {
        'GetCurrentThreadId': (0, 1), 'GetCurrentProcessId': (0, 2), 'GetCurrentProcess': (0, 0xFFFFFFFF),
        'GetCurrentThread': (0, 0xFFFFFFFE), 'GetVersion': (0, 0x23F00206), 'GetACP': (0, 1252),
        'GetThreadLocale': (0, 0x409), 'GetUserDefaultUILanguage': (0, 0x409),
        'GetSystemDefaultUILanguage': (0, 0x409), 'IsDebuggerPresent': (0, 0),
        'InitializeCriticalSection': (1, 0), 'EnterCriticalSection': (1, 0),
        'LeaveCriticalSection': (1, 0), 'DeleteCriticalSection': (1, 0), 'TryEnterCriticalSection': (1, 1),
        'SetErrorMode': (1, 0), 'GetConsoleCP': (0, 437), 'GetConsoleOutputCP': (0, 437),
        'GetStdHandle': (1, 0), 'FreeLibrary': (1, 1), 'SetThreadLocale': (1, 1), 'IsValidLocale': (2, 1),
        'Sleep': (1, 0), 'SwitchToThread': (0, 0), 'GetLogicalDrives': (0, 4), 'GlobalDeleteAtom': (1, 0),
        'ReleaseMutex': (1, 1), 'SetEvent': (1, 1), 'ResetEvent': (1, 1), 'GetTickCount': (0, 1000),
        'VirtualFree': (3, 1), 'LocalFree': (1, 0), 'GlobalFree': (1, 0), 'GlobalUnlock': (1, 1),
        'FindResourceW': (3, 0), 'LoadResource': (2, 0), 'SizeofResource': (2, 0), 'LockResource': (1, 0),
        'FreeResource': (1, 0), 'FindClose': (1, 1), 'FindNextFileW': (2, 0), 'GetDriveTypeW': (1, 3),
        'FileTimeToLocalFileTime': (2, 0), 'FileTimeToDosDateTime': (3, 0), 'SetEndOfFile': (1, 1),
        'DeleteFileW': (1, 1), 'CreateDirectoryW': (2, 1), 'GetTimeZoneInformation': (1, 0),
        'CreateEventW': (4, 0x9000), 'CreateMutexW': (3, 0x9004), 'OpenMutexW': (3, 0),
        'WaitForSingleObject': (2, 0), 'GetThreadPriority': (1, 0), 'SetThreadPriority': (2, 1),
        'GlobalAddAtomW': (1, 0xC001), 'GlobalFindAtomW': (1, 0), 'WritePrivateProfileStringW': (4, 1),
        'IsDBCSLeadByteEx': (2, 0), 'FormatMessageW': (7, 0),
    },
    'advapi32.dll': {
        'RegOpenKeyExW': (5, 2), 'RegQueryValueExW': (6, 2), 'RegCloseKey': (1, 0),
        'RegCreateKeyExW': (9, 5), 'RegSetValueExW': (6, 5), 'RegFlushKey': (1, 0),
    },
    'oleaut32.dll': {'SysFreeString': (1, 0)},
    'user32.dll': {'GetSystemMetrics': (1, 0), 'LoadStringW': (4, 0)},
}


class Win:
    """The Win32 surface the runtime and the game's loaders use, over a virtual install."""

    def __init__(self, m, files, ini):
        self.m = m
        self.exe_path = GAME_DIR + '\\Caster.exe'
        self.files = files            # resolve(path) -> bytes
        self.ini = ini                # lower-case basename -> parse_ini
        self.tls = {}
        self.last_error = 0
        self.handles = {}             # handle -> [path, bytearray, position]
        self.next_handle = 0x1000
        self.libs = {}
        self.opened = []
        self.missing = set()
        # Whether Shift is held, as `GetKeyState(VK_SHIFT)` answers it; None: no caller stated it,
        # and a read halts.
        self.shift = None
        h = m.handlers
        for dll, table in CONSTANT.items():
            for name, (n, v) in table.items():
                h[f'{dll}!{name}'] = (lambda v, n: lambda mm: (v, n))(v, n)
        k = 'kernel32.dll!'
        for name in ('GetLastError SetLastError GetModuleHandleW GetModuleFileNameW GetCommandLineW '
                     'GetStartupInfoW GetVersionExW GetSystemInfo VirtualAlloc VirtualQuery LocalAlloc '
                     'GlobalAlloc GlobalLock TlsGetValue TlsSetValue QueryPerformanceCounter '
                     'QueryPerformanceFrequency GetProcAddress LoadLibraryA LoadLibraryW LoadLibraryExW '
                     'GetCPInfo GetLocaleInfoW MultiByteToWideChar WideCharToMultiByte lstrlenW lstrcpynW '
                     'CompareStringW InterlockedExchange InterlockedCompareExchange InterlockedExchangeAdd '
                     'GetPrivateProfileStringW GetFullPathNameW GetFileAttributesW GetFileAttributesExW '
                     'FindFirstFileW CreateFileW ReadFile WriteFile GetFileSize SetFilePointer GetFileType '
                     'CloseHandle GetLocalTime').split():
            h[k + name] = getattr(self, name)
        h['oleaut32.dll!SysAllocStringLen'] = self.SysAllocStringLen
        h['oleaut32.dll!SysReAllocStringLen'] = self.SysReAllocStringLen
        for name in ('CharUpperBuffW', 'CharLowerBuffW', 'CharUpperW', 'CharNextW', 'GetKeyboardType',
                     'GetKeyState'):
            h['user32.dll!' + name] = getattr(self, name)
        self.dynamic = {}

    # process, memory, threads
    def GetLastError(self, mm):
        return self.last_error, 0

    def SetLastError(self, mm):
        self.last_error = mm.arg(0)
        return 0, 1

    def GetModuleHandleW(self, mm):
        return (FAKE_MODULE if mm.arg(0) == 0 else 0), 1

    def GetModuleFileNameW(self, mm):
        mod, buf, size = mm.arg(0), mm.arg(1), mm.arg(2)
        if mod not in (0, FAKE_MODULE):
            return 0, 3
        s = self.exe_path[:size - 1]
        put_wstr(mm, buf, s)
        return len(s), 3

    def GetCommandLineW(self, mm):
        if not hasattr(self, '_cmd'):
            self._cmd = mm.alloc(1024)
            put_wstr(mm, self._cmd, '"%s"' % self.exe_path)
        return self._cmd, 0

    def GetStartupInfoW(self, mm):
        mm.write(mm.arg(0), struct.pack('<I', 68) + bytes(64))
        return 0, 1

    def GetVersionExW(self, mm):
        mm.write(mm.arg(0) + 4, struct.pack('<IIII', 6, 2, 9200, 2))
        return 1, 1

    def GetSystemInfo(self, mm):
        mm.write(mm.arg(0), struct.pack('<HHIIIIIIIHH', 0, 0, 0x1000, 0x10000, 0x7FFEFFFF, 1, 1, 586,
                                        0x10000, 6, 0))
        return 0, 1

    def VirtualAlloc(self, mm):
        addr, size = mm.arg(0), mm.arg(1)
        return (addr if addr else mm.alloc(size)), 4

    def VirtualQuery(self, mm):
        addr, buf = mm.arg(0), mm.arg(1)
        mm.write(buf, struct.pack('<IIIIIII', addr & ~0xFFF, addr & ~0xFFFF, 4, 0x1000, 0x1000, 4, 0x20000))
        return 28, 3

    def LocalAlloc(self, mm):
        return mm.alloc(mm.arg(1)), 2

    def GlobalAlloc(self, mm):
        return mm.alloc(mm.arg(1)), 2

    def GlobalLock(self, mm):
        return mm.arg(0), 1

    def TlsGetValue(self, mm):
        return self.tls.get(mm.arg(0), 0), 1

    def TlsSetValue(self, mm):
        self.tls[mm.arg(0)] = mm.arg(1)
        return 1, 2

    def QueryPerformanceCounter(self, mm):
        mm.write(mm.arg(0), struct.pack('<Q', 123456))
        return 1, 1

    def QueryPerformanceFrequency(self, mm):
        mm.write(mm.arg(0), struct.pack('<Q', 1000000))
        return 1, 1

    def GetLocalTime(self, mm):
        mm.write(mm.arg(0), struct.pack('<8H', 2026, 1, 1, 1, 12, 0, 0, 0))
        return 0, 1

    # libraries
    def _load(self, name):
        key = name.lower()
        if key not in self.libs:
            self.libs[key] = 0x71000000 + 0x10000 * len(self.libs)
        return self.libs[key]

    def LoadLibraryA(self, mm):
        return self._load(astr(mm, mm.arg(0))), 1

    def LoadLibraryW(self, mm):
        return self._load(wstr(mm, mm.arg(0))), 1

    def LoadLibraryExW(self, mm):
        return self._load(wstr(mm, mm.arg(0))), 3

    def GetProcAddress(self, mm):
        p = mm.arg(1)
        name = '#%d' % p if p < 0x10000 else astr(mm, p)
        if name not in DYNAMIC:
            return 0, 2
        if name not in self.dynamic:
            n, v = DYNAMIC[name]
            self.dynamic[name] = mm.add_stub('dynamic!' + name, (lambda v, n: lambda m2: (v, n))(v, n))
        return self.dynamic[name], 2

    # locale and strings
    def GetCPInfo(self, mm):
        mm.write(mm.arg(1), struct.pack('<I', 1) + b'?\0' + bytes(12))
        return 1, 2

    def GetLocaleInfoW(self, mm):
        typ, buf, n = mm.arg(1), mm.arg(2), mm.arg(3)
        table = {0x1E: ':', 0x1F: '.', 0x1D: '/', 0x0E: '.', 0x0F: ',', 0x14: '$', 0x1004: '1252',
                 0x1B: '0', 0x1C: '0', 0x19: '2', 0x1A: '2', 0x0D: '0', 0x0B: '1'}
        s = table.get(typ & 0xFFFF, '')
        if n:
            put_wstr(mm, buf, s)
        return len(s) + 1, 4

    def MultiByteToWideChar(self, mm):
        src, srclen, dst, dstlen = mm.arg(2), mm.arg(3), mm.arg(4), mm.arg(5)
        if srclen == 0xFFFFFFFF:
            b = mm.read(src, 65536)
            b = b[:b.index(0) + 1]
        else:
            b = mm.read(src, srclen)
        s = b.decode('latin1')
        if dstlen == 0:
            return len(s), 6
        mm.write(dst, s[:dstlen].encode('utf-16-le'))
        return min(len(s), dstlen), 6

    def WideCharToMultiByte(self, mm):
        src, srclen, dst, dstlen = mm.arg(2), mm.arg(3), mm.arg(4), mm.arg(5)
        if srclen == 0xFFFFFFFF:
            s = (wstr(mm, src, 65536) or '') + '\0'
        else:
            s = mm.read(src, srclen * 2).decode('utf-16-le')
        b = s.encode('latin1', 'replace')
        if dstlen == 0:
            return len(b), 8
        mm.write(dst, b[:dstlen])
        return min(len(b), dstlen), 8

    def lstrlenW(self, mm):
        return len(wstr(mm, mm.arg(0)) or ''), 1

    def lstrcpynW(self, mm):
        d, s, n = mm.arg(0), mm.arg(1), mm.arg(2)
        put_wstr(mm, d, (wstr(mm, s) or '')[:max(n - 1, 0)])
        return d, 3

    def CompareStringW(self, mm):
        fl, s1, n1, s2, n2 = mm.arg(1), mm.arg(2), mm.arg(3), mm.arg(4), mm.arg(5)
        a = wstr(mm, s1) if n1 == 0xFFFFFFFF else mm.read(s1, n1 * 2).decode('utf-16-le')
        b = wstr(mm, s2) if n2 == 0xFFFFFFFF else mm.read(s2, n2 * 2).decode('utf-16-le')
        if fl & 1:
            a, b = a.lower(), b.lower()
        return (1 if a < b else 3 if a > b else 2), 6

    def SysAllocStringLen(self, mm):
        src, n = mm.arg(0), mm.arg(1)
        return self._bstr(mm, src, n), 2

    def SysReAllocStringLen(self, mm):
        pp, src, n = mm.arg(0), mm.arg(1), mm.arg(2)
        mm.w32(pp, self._bstr(mm, src, n))
        return 1, 3

    def _bstr(self, mm, src, n):
        a = mm.alloc(n * 2 + 8) + 4
        mm.w32(a - 4, n * 2)
        if src:
            mm.write(a, mm.read(src, n * 2))
        mm.write(a + n * 2, b'\0\0')
        return a

    def CharUpperBuffW(self, mm):
        a, n = mm.arg(0), mm.arg(1)
        mm.write(a, mm.read(a, n * 2).decode('utf-16-le').upper().encode('utf-16-le'))
        return n, 2

    def CharLowerBuffW(self, mm):
        a, n = mm.arg(0), mm.arg(1)
        mm.write(a, mm.read(a, n * 2).decode('utf-16-le').lower().encode('utf-16-le'))
        return n, 2

    def CharUpperW(self, mm):
        a = mm.arg(0)
        if a < 0x10000:
            return ord(chr(a).upper()[0]), 1
        put_wstr(mm, a, wstr(mm, a).upper())
        return a, 1

    def CharNextW(self, mm):
        a = mm.arg(0)
        return a + (2 if mm.read(a, 2) != b'\0\0' else 0), 1

    def GetKeyboardType(self, mm):
        return (4 if mm.arg(0) == 0 else 0), 1

    def GetKeyState(self, mm):
        """Shift alone, from `shift`: held, the high bit of the SHORT set (the caller tests its
        sign, `@Ui@HumanAttackType` $006D20BF); else 0. Another key, or Shift unstated, halts."""
        vk = mm.arg(0)
        if vk != 0x10 or self.shift is None:
            mm.halt = (f'GetKeyState({vk:#x}) is not answered: only VK_SHIFT, once a caller '
                       'states Shift')
            mm.uc.emu_stop()
            return 0, 1
        return (0xFFFF8000 if self.shift else 0), 1

    def _xchg(self, mm, new):
        a = mm.arg(0)
        old = mm.u32(a)
        mm.w32(a, new(old))
        return old

    def InterlockedExchange(self, mm):
        v = mm.arg(1)
        return self._xchg(mm, lambda o: v), 2

    def InterlockedCompareExchange(self, mm):
        a, ex, cmp = mm.arg(0), mm.arg(1), mm.arg(2)
        old = mm.u32(a)
        if old == cmp:
            mm.w32(a, ex)
        return old, 3

    def InterlockedExchangeAdd(self, mm):
        v = mm.arg(1)
        return self._xchg(mm, lambda o: (o + v) & 0xFFFFFFFF), 2

    # files
    def GetPrivateProfileStringW(self, mm):
        sec, key, dflt, buf, size, fname = mm.args(6)
        sec_s, key_s, d_s, f_s = wstr(mm, sec), wstr(mm, key), wstr(mm, dflt) or '', wstr(mm, fname)
        table = self.ini.get(resolve(f_s).rsplit('\\', 1)[-1])
        if table is None:
            self.missing.add(f_s)
            val = d_s
        elif sec_s is None:
            val = '\0'.join(table) + '\0'
        elif key_s is None:
            val = '\0'.join(table.get(sec_s.lower(), {})) + '\0'
        else:
            val = table.get(sec_s.lower(), {}).get(key_s.lower(), d_s)
        val = val[:size - 1]
        put_wstr(mm, buf, val)
        return (len(val.rstrip('\0')) if key_s is not None else len(val)), 6

    def GetFullPathNameW(self, mm):
        p = wstr(mm, mm.arg(0))
        n, buf, part = mm.arg(1), mm.arg(2), mm.arg(3)
        if '\\' not in p and ':' not in p:
            p = GAME_DIR + '\\' + p
        if n < len(p) + 1:
            return len(p) + 1, 4
        put_wstr(mm, buf, p)
        if part:
            mm.w32(part, buf + 2 * (p.rfind('\\') + 1))
        return len(p), 4

    def GetFileAttributesW(self, mm):
        p = resolve(wstr(mm, mm.arg(0)))
        if p in self.files:
            return 0x80, 1
        if any(f.startswith(p.rstrip('\\') + '\\') for f in self.files):
            return 0x10, 1
        return 0xFFFFFFFF, 1

    def GetFileAttributesExW(self, mm):
        p = resolve(wstr(mm, mm.arg(0)))
        if p in self.files:
            mm.write(mm.arg(2), struct.pack('<I', 0x80) + bytes(28) + struct.pack('<I', len(self.files[p])))
            return 1, 3
        self.last_error = 2
        return 0, 3

    def FindFirstFileW(self, mm):
        self.last_error = 2
        return 0xFFFFFFFF, 2

    def CreateFileW(self, mm):
        p = wstr(mm, mm.arg(0))
        access, disp = mm.arg(1), mm.arg(4)
        key = resolve(p)
        self.opened.append(p)
        # Writing a file that does not exist, or truncating one: a log or a save, kept in memory.
        # An existing file opened for read/write (Delphi's default FileMode, used by the script
        # loader) is served with its contents.
        if access & 0x40000000 and (disp in (1, 2) or key not in self.files):
            data = bytearray()
        elif key in self.files:
            data = bytearray(self.files[key])
        else:
            self.last_error = 2
            self.missing.add(p)
            return 0xFFFFFFFF, 7
        h = self.next_handle
        self.next_handle += 4
        self.handles[h] = [p, data, 0]
        return h, 7

    def ReadFile(self, mm):
        h, buf, n, nread = mm.arg(0), mm.arg(1), mm.arg(2), mm.arg(3)
        f = self.handles[h]
        data = bytes(f[1][f[2]:f[2] + n])
        mm.write(buf, data)
        f[2] += len(data)
        if nread:
            mm.w32(nread, len(data))
        return 1, 5

    def WriteFile(self, mm):
        h, buf, n, nw = mm.arg(0), mm.arg(1), mm.arg(2), mm.arg(3)
        if h in self.handles:
            self.handles[h][1] += mm.read(buf, n)
        if nw:
            mm.w32(nw, n)
        return 1, 5

    def GetFileSize(self, mm):
        return len(self.handles[mm.arg(0)][1]), 2

    def SetFilePointer(self, mm):
        h, dist, method = mm.arg(0), mm.arg(1), mm.arg(3)
        f = self.handles[h]
        dist = dist - (1 << 32) if dist & 0x80000000 else dist
        f[2] = [0, f[2], len(f[1])][method] + dist
        return f[2], 4

    def GetFileType(self, mm):
        return (1 if mm.arg(0) in self.handles else 0), 1

    def CloseHandle(self, mm):
        self.handles.pop(mm.arg(0), None)
        return 1, 1


def game_files(version, scripts=None):
    """The virtual install of `version`: (files by resolved path, parsed INI by basename).
    `scripts`, {file name: bytes}, replaces each named `.CAS` file of the install."""
    if version not in FILE_SETS:
        raise SystemExit(f'version {version!r} is none of {sorted(FILE_SETS)}')
    sources = {}
    for entry in FILE_SETS[version]:
        names = [os.path.join(entry, f) for f in os.listdir(entry)] if os.path.isdir(entry) else [entry]
        for path in names:
            sources[os.path.basename(path).lower()] = path
    replaced = {}
    for name, data in (scripts or {}).items():
        if not name.lower().endswith('.cas') or name.lower() not in sources:
            raise SystemExit(f'{version}: the install has no script {name!r} to replace')
        replaced[name.lower()] = data
    files, ini = {}, {}
    for low, path in sources.items():
        data = replaced[low] if low in replaced else open(path, 'rb').read()
        name = os.path.basename(path)
        for sub in ('', 'data\\'):
            files[resolve(GAME_DIR + '\\' + sub + name)] = data
        if low.endswith('.ini'):
            ini[low] = parse_ini(data.decode('latin1'))
    return files, ini


def boot(version, path=None, scripts=None):
    """A machine after the runtime's startup and `@Init@GameInitialize` for `version`, with the
    script set `scripts` (`game_files`)."""
    m = Machine(path)
    files, ini = game_files(version, scripts)
    m.win = Win(m, files, ini)
    m.version = version
    m.skipped_inits = []

    def unit_init(uc, addr, size, user):
        name = m.sym.name(uc.reg_read(UC_X86_REG_ESI))
        if name.startswith('@Vcl@'):
            m.skipped_inits.append(name)
            uc.reg_write(UC_X86_REG_EIP, INITUNITS_NEXT)
    hook = m.uc.hook_add(UC_HOOK_CODE, unit_init, begin=INITUNITS_CALL, end=INITUNITS_CALL)
    m.uc.reg_write(UC_X86_REG_ESP, STACK_TOP - 0x100)
    m.w32(STACK_TOP - 0x100, SENTINEL)
    t = time.time()
    m._run(ENTRY, AFTER_INITEXE, 0)
    m.uc.hook_del(hook)
    m.call(GAME_INITIALIZE)
    m.boot_seconds = time.time() - t
    if m.win.missing:
        raise Halt(f'{version}: the game asked for files the virtual install lacks: {sorted(m.win.missing)}')
    return m


# The post-startup cache ----------------------------------------------------------------------------

CACHE_FORMAT = 2


def cache_dir():
    return os.environ.get('CASTER_MACHINE_CACHE') or os.path.join(os.path.expanduser('~'), '.cache',
                                                                 'caster-machine')


def _cache_key(version, md5, scripts=None):
    h = hashlib.sha256()
    h.update(f'{CACHE_FORMAT}\0{version}\0{md5}\0'.encode())
    h.update(open(os.path.abspath(__file__), 'rb').read())
    files, _ini = game_files(version, scripts)
    for k in sorted(files):
        h.update(k.encode() + b'\0' + hashlib.sha256(files[k]).digest())
    return h.hexdigest()


def _save(m, path):
    pages, ctx, heap = m.snapshot()
    state = {
        'mapped': sorted(pages),
        'pages': {p: zlib.compress(b, 1) for p, b in pages.items() if any(b)},
        'ctx': ctx, 'heap': heap, 'next_stub': m.next_stub,
        'dynamic': list(m.win.dynamic.items()),
        'win': {k: getattr(m.win, k) for k in ('tls', 'last_error', 'handles', 'next_handle', 'libs')},
        'boot_seconds': m.boot_seconds, 'skipped_inits': m.skipped_inits,
    }
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + '.%d.tmp' % os.getpid()
    with open(tmp, 'wb') as f:
        pickle.dump(state, f, protocol=pickle.HIGHEST_PROTOCOL)
    os.replace(tmp, path)


def _load(version, path, exe, scripts=None):
    state = pickle.load(open(path, 'rb'))
    m = Machine(exe)
    files, ini = game_files(version, scripts)
    m.win = Win(m, files, ini)
    m.version = version
    for name, a in state['dynamic']:
        n, v = DYNAMIC[name]
        m.imports[a] = 'dynamic!' + name
        m.handlers['dynamic!' + name] = (lambda v, n: lambda m2: (v, n))(v, n)
        m.win.dynamic[name] = a
    m.next_stub = state['next_stub']
    for k, v in state['win'].items():
        setattr(m.win, k, v)
    for p in state['mapped']:
        m._map(p)
        b = state['pages'].get(p)
        m.uc.mem_write(p, zlib.decompress(b) if b is not None else bytes(PAGE))
    m.uc.context_restore(state['ctx'])
    m.heap = state['heap']
    m.boot_seconds = state['boot_seconds']
    m.skipped_inits = state['skipped_inits']
    return m


def boot_cached(version, path=None, scripts=None):
    """`boot(version, scripts=scripts)`, from the on-disk cache when it holds this version's
    post-startup machine (see the module docstring). Returns the machine and whether it came from
    the cache."""
    default, md5 = identity()
    exe = path or default
    key = _cache_key(version, md5, scripts)[:20]
    entry = os.path.join(cache_dir(), '%s-%s.pickle' % (version, key))
    if os.path.exists(entry):
        return _load(version, entry, exe, scripts), True
    m = boot(version, exe, scripts)
    _save(m, entry)
    return m, False
