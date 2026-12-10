import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPresetSettings,
  parseProfile,
  serializeProfile,
  SETTING_DEFINITIONS,
} from './btvConfig';
import {
  estimatePerformance,
  recommendPresetForHardware,
  stepAdaptiveQuality,
} from './btvOptimizer';

test('all presets populate every setting definition including warning overdrive', () => {
  const presets = ['potato', 'low', 'medium', 'high', 'ultra', 'max', 'warning'] as const;
  for (const preset of presets) {
    const state = buildPresetSettings(preset);
    for (const def of SETTING_DEFINITIONS) {
      assert.notEqual(state[def.id], undefined, `Missing ${def.id} in preset ${preset}`);
    }
  }

  const maxPreset = buildPresetSettings('max');
  const warningPreset = buildPresetSettings('warning');
  assert.equal(warningPreset.renderScale, 1200);
  assert.ok(Number(warningPreset.renderScale) > 1000);
  assert.equal(warningPreset.fogDensity, Number(maxPreset.fogDensity) * 2);
  assert.equal(warningPreset.volumetricFogQuality, '40');
  assert.equal(warningPreset.cloudQuality, '8');
  assert.equal(warningPreset.shadowQuality, '8192');
});

test('profile serialization roundtrips and rejects invalid JSON', () => {
  const medium = buildPresetSettings('medium');
  medium.renderScale = 90;
  const json = serializeProfile('medium', medium);
  const parsed = parseProfile(json);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.preset, 'medium');
    assert.equal(parsed.settings.renderScale, 90);
  }

  const badEmpty = parseProfile('   ');
  assert.equal(badEmpty.ok, false);
  const badSyntax = parseProfile('{ broken');
  assert.equal(badSyntax.ok, false);
});

test('adaptive optimizer steps down from warning 1200% and normal presets in priority order', () => {
  const warn = buildPresetSettings('warning');
  const warnStep = stepAdaptiveQuality(warn, 12, 60, false);
  assert.equal(warnStep.action, 'step_down');
  assert.equal(warnStep.changedKey, 'renderScale');
  assert.equal(warnStep.nextSettings.renderScale, 720);

  const high = buildPresetSettings('high');
  const step1 = stepAdaptiveQuality(high, 32, 60, false);
  assert.equal(step1.action, 'step_down');
  assert.equal(step1.changedKey, 'renderScale');

  const floorScale = { ...high, renderScale: 55 };
  const step2 = stepAdaptiveQuality(floorScale, 32, 60, false);
  assert.equal(step2.changedKey, 'volumetricFogQuality');

  const floorFog = { ...floorScale, volumetricFogQuality: '4' };
  const step3 = stepAdaptiveQuality(floorFog, 32, 60, false);
  assert.equal(step3.changedKey, 'cloudQuality');
});

test('benchmark recommends higher preset on Windows RTX than legacy GL4ES and never auto-picks warning', () => {
  const rtx = recommendPresetForHardware('windows_rtx', 60);
  const gl4es = recommendPresetForHardware('gl4es_compat', 60);
  assert.equal(rtx.preset, 'max');
  assert.equal(gl4es.preset, 'potato');
});

test('shaders disabled produces lower frame time than ultra preset', () => {
  const ultra = buildPresetSettings('ultra');
  const onEst = estimatePerformance(ultra, 'adreno_mobileglues');
  const offEst = estimatePerformance({ ...ultra, shadersEnabled: false }, 'adreno_mobileglues');
  assert.ok(offEst.frameTimeMs < onEst.frameTimeMs);
});
