You are the independent Claude reviewer for Method A task F272.7. Review only; do not edit files, run shell commands, delegate, or launch another workflow. The wrapper disables project customizations and supplies Read/Glob/Grep only.

Task: give Warlord Rust its admitted public state and move the melee -3 reader off the bare requested `rust` key. Reuse F276's single request-time admission, which reads calculated `Units[target].Fantastic` once and writes native `CombatEnchantmentFlags.EncRust` on acceptance. Do not introduce another Fantastic eligibility predicate. Native recalculation reads aggregate `EnchantmentFlags.EncRust`. F242, a later task, owns Rust's permanent clears. Preserve whole-run flat fallback only for unqualified complete input closures; no prepass, recursion, or second derivation.

Relevant files: `Calculator/cast_execution.js`, `Calculator/stats.js`, `Calculator/combat_abilities.js`, `Calculator/stats_identity.js`, `tools/unit_checks/derivation_stages.js`, existing Rust fixtures in `Calculator/presets_buildings_and_machines.js`, and the F276 report at `.reviews/rust-four/REPORT.F276.md`. Source citations already reviewed in F276 are in `Reference docs/Caster binary/F250.2.combat.reconstruction.md` and `Reference docs/Script source/Warlord 1.5.12.9/UnitCalc.CAS`.

Exact implementation diff against commit 8143cd1:

```diff
diff --git a/Calculator/combat_abilities.js b/Calculator/combat_abilities.js
@@
-  if (version && version.startsWith('com2_warlord')
-      && (hasAbil(abilities, 'rust') || identityPredicates.emitRustStep)) {
+  // Emit the native block for every Warlord recalculation. Its positioned `when`
+  // reads EncRust from the running calculated record (stats.js / cast_execution.js),
+  // so a requested but refused cast cannot manufacture the melee write.
+  if (version && version.startsWith('com2_warlord')) {
diff --git a/Calculator/stats.js b/Calculator/stats.js
@@
-    emitRustStep: castMode,
     emitSpiritLinkStep: castMode,
@@
+  // Qualified execution publishes the native carrier left by the admitted handler and final
+  // recalculation. The temporary whole-run flat fallback has no positioned EncRust writer yet;
+  // it retains the marked-input approximation until F279.5 removes that execution mode.
+  if (isWarlord && castMode) {
+    const rustPresent = unitEnchantmentPresent(statUnit, version, 'rust', statRunContext.base);
+    if (rustPresent || 'rust' in grantedAbilities) grantedAbilities.rust = rustPresent;
+  }
diff --git a/Calculator/stats_identity.js b/Calculator/stats_identity.js
@@
   transmuteEquipment: { modern: 'EncTransmuteEquipment' },
+  rust: { modern: 'EncRust' },
diff --git a/tools/unit_checks/derivation_stages.js b/tools/unit_checks/derivation_stages.js
@@
   assert(rustSequence.statTrace.some(event => event.id === 'rust'),
     'one admitted Rust carrier drives the native region-d arithmetic');
+  const rustApplication = rustSequence.castExecution.admissions.find(event =>
+    event.kind === 'application' && event.requestId === rustAdmission.requestId);
+  assert(rustApplication && rustApplication.changed,
+    'admitted Rust writes its native combat-source carrier before recalculation');
+  assertEqual(rustSequence.abilities.rust, true,
+    'final publication reads admitted EncRust from the recalculated native aggregate');
@@
   assert(!clergyRustAdmission.admitted && clergyRustAdmission.reads[0].value[0].fantastic,
     'Sanctify clergy Fantastic is visible to Rust on the calculated record and refuses the curse');
+  assertEqual(clergyRust.abilities.rust, false,
+    'a refused Rust request publishes no Rust ability from the final calculated record');
+  assert(!clergyRust.statTrace.some(event => event.id === 'rust'),
+    'the native melee reader ignores the bare requested key after refusal');
```

Verification supplied: `npm test` passed: CAS citations, 459 provenance formulas (423 VERIFIED, 36 existing UNVERIFIED), 41 provenance assertions, 1,248 fixtures / 4,960 moment comparisons / 24,960 category comparisons, and 36,411 Node assertions. Existing numeric fixtures cover accepted calculated-record Rust (`rustCalculatedAdmissionAfterSpiritLinkApotheosisWarlord`, missile strength 20 to 17) and refused calculated-record Rust (`rustRefusedBySanctifiedClergyCalculatedFantasticWarlord`, strength remains 10), and existing melee Rust fixtures cover the -3 result. The focused structural checks also assert that an unsupported Rust + Chaos Channels flight input selects flat mode and retains `abilities.rust === true`, preventing native publication from erasing the explicit fallback approximation. No page code changed, so TESTS.md requires `npm test`, not Playwright.

Find concrete defects only, with severity, file/line, impact, and correction. Separate optional suggestions. Check especially that the final public state comes from native final recalculation, that rejected requests cannot reach melee through the requested map, flat fallback remains functional, no second eligibility predicate appears, and F242's clears were not preempted. Suite count is a cost: recommend a new test only for a genuinely uncovered claim that cannot enter as a preset fixture; folding into an existing suite or relying on an existing discriminating fixture is valid.
