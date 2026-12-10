import { BtvSettingsState } from '../lib/btvConfig';
import { GeneratedFile } from './fabricModFiles';

interface BiomeCatalogEntry {
  slug: string;
  biomeId: string;
  climate: 'overworld' | 'warm' | 'desert' | 'cold' | 'snow' | 'swamp' | 'pale' | 'ocean' | 'nether' | 'end' | 'cave';
  waterColor: string;
  waterOpacity: number;
  airScatter: [number, number, number];
  airAbsorb: [number, number, number];
  fogColor: string;
}

const BIOME_LIST: Array<[string, BiomeCatalogEntry['climate'], string?, number?]> = [
  ['bamboo_jungle', 'warm', '#1896B0', 0.34],
  ['bamboo_jungle_hills', 'warm', '#1896B0', 0.34],
  ['basalt_deltas', 'nether', '#6E3228', 0.88],
  ['beach', 'overworld', '#2AA8D4', 0.26],
  ['birch_forest', 'overworld', '#2492BE', 0.32],
  ['birch_forest_hills', 'overworld', '#2492BE', 0.32],
  ['birch_forest_hills_mutated', 'overworld', '#2492BE', 0.32],
  ['birch_forest_mutated', 'overworld', '#2492BE', 0.32],
  ['cherry_grove', 'overworld', '#349FC4', 0.3],
  ['cold_beach', 'cold', '#1D7CA8', 0.34],
  ['cold_ocean', 'ocean', '#166CA0', 0.34],
  ['cold_taiga', 'snow', '#1C729C', 0.38],
  ['cold_taiga_hills', 'snow', '#1C729C', 0.38],
  ['cold_taiga_mutated', 'snow', '#1C729C', 0.38],
  ['crimson_forest', 'nether', '#8E2822', 0.88],
  ['deep_cold_ocean', 'ocean', '#115888', 0.4],
  ['deep_dark', 'cave', '#1A3A4E', 0.65],
  ['deep_frozen_ocean', 'snow', '#135D8E', 0.4],
  ['deep_lukewarm_ocean', 'ocean', '#198BB0', 0.32],
  ['deep_ocean', 'ocean', '#126098', 0.38],
  ['deep_warm_ocean', 'ocean', '#1CAED0', 0.26],
  ['desert', 'desert', '#2FA8D2', 0.3],
  ['desert_hills', 'desert', '#2FA8D2', 0.3],
  ['desert_mutated', 'desert', '#2FA8D2', 0.3],
  ['dripstone_caves', 'cave', '#216A82', 0.52],
  ['extreme_hills', 'cold', '#207FA8', 0.34],
  ['extreme_hills_edge', 'cold', '#207FA8', 0.34],
  ['extreme_hills_mutated', 'cold', '#207FA8', 0.34],
  ['extreme_hills_plus_trees', 'cold', '#207FA8', 0.34],
  ['extreme_hills_plus_trees_mutated', 'cold', '#207FA8', 0.34],
  ['flower_forest', 'overworld', '#2B9EC8', 0.3],
  ['forest', 'overworld', '#248EB8', 0.34],
  ['forest_hills', 'overworld', '#248EB8', 0.34],
  ['frozen_ocean', 'snow', '#196C9E', 0.36],
  ['frozen_peaks', 'snow', '#1B6E9E', 0.38],
  ['frozen_river', 'snow', '#1C72A4', 0.34],
  ['grove', 'snow', '#1E74A2', 0.36],
  ['hell', 'nether', '#903324', 0.88],
  ['ice_mountains', 'snow', '#1D74A8', 0.36],
  ['ice_plains', 'snow', '#1E78AC', 0.36],
  ['ice_plains_spikes', 'snow', '#2282B8', 0.34],
  ['jagged_peaks', 'snow', '#1B6E9E', 0.38],
  ['jungle', 'warm', '#1E92AE', 0.34],
  ['jungle_edge', 'warm', '#2098B4', 0.32],
  ['jungle_hills', 'warm', '#1E92AE', 0.34],
  ['jungle_mutated', 'warm', '#1E92AE', 0.34],
  ['lukewarm_ocean', 'ocean', '#1D98B8', 0.3],
  ['lush_caves', 'cave', '#2698A8', 0.42],
  ['mangrove_swamp', 'swamp', '#3A6B5C', 0.58],
  ['meadow', 'overworld', '#2A9EC8', 0.3],
  ['mega_taiga', 'cold', '#207A9C', 0.36],
  ['mega_taiga_hills', 'cold', '#207A9C', 0.36],
  ['mesa', 'desert', '#359AB4', 0.34],
  ['mesa_bryce', 'desert', '#359AB4', 0.34],
  ['mesa_plateau', 'desert', '#359AB4', 0.34],
  ['mesa_plateau_mutated', 'desert', '#359AB4', 0.34],
  ['mesa_plateau_stone', 'desert', '#359AB4', 0.34],
  ['mesa_plateau_stone_mutated', 'desert', '#359AB4', 0.34],
  ['mushroom_island', 'overworld', '#5C4D8C', 0.42],
  ['mushroom_island_shore', 'overworld', '#5C4D8C', 0.38],
  ['ocean', 'ocean', '#187EB4', 0.32],
  ['pale_garden', 'pale', '#5C6B78', 0.52],
  ['plains', 'overworld', '#2898C4', 0.3],
  ['redwood_taiga_hills_mutated', 'cold', '#207A9C', 0.36],
  ['redwood_taiga_mutated', 'cold', '#207A9C', 0.36],
  ['river', 'overworld', '#269BC8', 0.28],
  ['roofed_forest', 'overworld', '#247E9C', 0.38],
  ['roofed_forest_mutated', 'overworld', '#247E9C', 0.38],
  ['savanna', 'warm', '#2BA0B8', 0.3],
  ['savanna_mutated', 'warm', '#2BA0B8', 0.3],
  ['savanna_plateau', 'warm', '#2BA0B8', 0.3],
  ['savanna_plateau_mutated', 'warm', '#2BA0B8', 0.3],
  ['snowy_slopes', 'snow', '#1E76A6', 0.36],
  ['soulsand_valley', 'nether', '#246672', 0.86],
  ['stone_beach', 'cold', '#217CA4', 0.34],
  ['stony_peaks', 'cold', '#2588AE', 0.34],
  ['sunflower_plains', 'overworld', '#2B9EC8', 0.3],
  ['swampland', 'swamp', '#496E4B', 0.56],
  ['swampland_mutated', 'swamp', '#496E4B', 0.56],
  ['taiga', 'cold', '#217A9C', 0.36],
  ['taiga_hills', 'cold', '#217A9C', 0.36],
  ['taiga_mutated', 'cold', '#217A9C', 0.36],
  ['the_end', 'end', '#422C6E', 0.72],
  ['warm_ocean', 'ocean', '#24B4D4', 0.22],
  ['warped_forest', 'nether', '#1E7E82', 0.84],
  ['windswept_forest', 'cold', '#207FA8', 0.34],
  ['windswept_gravelly_hills', 'cold', '#207FA8', 0.34],
  ['windswept_hills', 'cold', '#207FA8', 0.34],
  ['windswept_savanna', 'warm', '#2BA0B8', 0.3],
];

function resolveBiomeWaterIdentifier(
  slug: string,
  climate: BiomeCatalogEntry['climate'],
): string {
  if (slug.startsWith('deep_') && slug.endsWith('ocean')) {
    return 'btv:deep_ocean_water';
  }
  if (climate === 'ocean' || slug === 'frozen_ocean') {
    return 'btv:default_water';
  }
  if (climate === 'swamp') {
    return 'btv:swamp_water';
  }
  return 'btv:calm_water';
}

function climateScatter(climate: BiomeCatalogEntry['climate']): {
  airScatter: [number, number, number];
  airAbsorb: [number, number, number];
  waterScatter: [number, number, number];
  waterAbsorb: [number, number, number];
  fogColor: string;
  atmoId: string;
  cgId: string;
  lightId: string;
  airDensity: number;
} {
  switch (climate) {
    case 'desert':
      return {
        airScatter: [0.0064, 0.0056, 0.0041],
        airAbsorb: [0.032, 0.036, 0.044],
        waterScatter: [0.0024, 0.0118, 0.0165],
        waterAbsorb: [0.19, 0.062, 0.029],
        fogColor: '#DECBA8',
        atmoId: 'btv:desert_atmospherics',
        cgId: 'btv:desert_color_grading',
        lightId: 'btv:desert_lighting',
        airDensity: 0.13,
      };
    case 'warm':
      return {
        airScatter: [0.005, 0.0055, 0.0051],
        airAbsorb: [0.042, 0.035, 0.031],
        waterScatter: [0.0022, 0.0132, 0.0175],
        waterAbsorb: [0.18, 0.058, 0.027],
        fogColor: '#B8D8E6',
        atmoId: 'btv:warmish_atmospherics',
        cgId: 'btv:warmish_color_grading',
        lightId: 'btv:warmish_lighting',
        airDensity: 0.18,
      };
    case 'cold':
    case 'snow':
      return {
        airScatter: [0.0046, 0.0056, 0.0072],
        airAbsorb: [0.046, 0.038, 0.028],
        waterScatter: [0.0018, 0.0112, 0.0185],
        waterAbsorb: [0.24, 0.078, 0.031],
        fogColor: '#B8CDE4',
        atmoId: 'btv:ice_plains_spikes_atmospherics',
        cgId: 'btv:cold_color_grading',
        lightId: 'btv:cold_lighting',
        airDensity: 0.16,
      };
    case 'swamp':
      return {
        airScatter: [0.0058, 0.0067, 0.0046],
        airAbsorb: [0.048, 0.039, 0.052],
        waterScatter: [0.0055, 0.0145, 0.0068],
        waterAbsorb: [0.28, 0.165, 0.21],
        fogColor: '#8CA48A',
        atmoId: 'btv:swampland_atmospherics',
        cgId: 'btv:swampland_color_grading',
        lightId: 'btv:swampland_lighting',
        airDensity: 0.24,
      };
    case 'pale':
      return {
        airScatter: [0.006, 0.0062, 0.0066],
        airAbsorb: [0.052, 0.052, 0.05],
        waterScatter: [0.0032, 0.0096, 0.0124],
        waterAbsorb: [0.23, 0.095, 0.068],
        fogColor: '#98A2B0',
        atmoId: 'btv:pale_garden_atmospherics',
        cgId: 'btv:pale_garden_color_grading',
        lightId: 'btv:pale_garden_lighting',
        airDensity: 0.27,
      };
    case 'nether':
      return {
        airScatter: [0.009, 0.0038, 0.0026],
        airAbsorb: [0.028, 0.064, 0.072],
        waterScatter: [0.0085, 0.0038, 0.0026],
        waterAbsorb: [0.18, 0.26, 0.3],
        fogColor: '#542018',
        atmoId: 'btv:hell_atmospherics',
        cgId: 'btv:hot_color_grading',
        lightId: 'btv:nether_lighting',
        airDensity: 0.3,
      };
    case 'end':
      return {
        airScatter: [0.0042, 0.0032, 0.0076],
        airAbsorb: [0.06, 0.068, 0.042],
        waterScatter: [0.0045, 0.0042, 0.012],
        waterAbsorb: [0.24, 0.18, 0.095],
        fogColor: '#1B142C',
        atmoId: 'btv:end_atmospherics',
        cgId: 'btv:coolish_color_grading',
        lightId: 'btv:end_lighting',
        airDensity: 0.21,
      };
    case 'cave':
      return {
        airScatter: [0.0042, 0.005, 0.0056],
        airAbsorb: [0.054, 0.048, 0.044],
        waterScatter: [0.0026, 0.0122, 0.0168],
        waterAbsorb: [0.21, 0.072, 0.036],
        fogColor: '#283644',
        atmoId: 'btv:vibrant_atmosphere',
        cgId: 'btv:lush_caves_color_grading',
        lightId: 'btv:vibrant_lighting',
        airDensity: 0.22,
      };
    case 'ocean':
      return {
        airScatter: [0.0043, 0.006, 0.008],
        airAbsorb: [0.042, 0.032, 0.024],
        waterScatter: [0.0019, 0.0135, 0.0195],
        waterAbsorb: [0.21, 0.064, 0.024],
        fogColor: '#A9CEE8',
        atmoId: 'btv:vibrant_atmosphere',
        cgId: 'btv:coolish_color_grading',
        lightId: 'btv:coolish_lighting',
        airDensity: 0.13,
      };
    default:
      return {
        airScatter: [0.0047, 0.0058, 0.0074],
        airAbsorb: [0.041, 0.034, 0.027],
        waterScatter: [0.0021, 0.0128, 0.018],
        waterAbsorb: [0.2, 0.066, 0.028],
        fogColor: '#B8CFE5',
        atmoId: 'btv:vibrant_atmosphere',
        cgId: 'btv:vibrant_color_grading',
        lightId: 'btv:vibrant_lighting',
        airDensity: 0.15,
      };
  }
}

function makeAtmosphereFile(
  path: string,
  identifier: string,
  zenithDay: [number, number, number],
  horizonDay: [number, number, number],
  sunsetTint: [number, number, number],
  rayleighScale = 1.0,
): GeneratedFile {
  return {
    path,
    content: JSON.stringify(
      {
        format_version: '1.21.40',
        'minecraft:atmosphere_settings': {
          description: { identifier },
          horizon_blend_stops: {
            min: { '0.000000': 0.24, '0.170000': 0.24, '0.215000': 0.28, '0.240000': 0.31, '0.300000': 0.2, '0.500000': 0.18, '0.694000': 0.2, '0.740000': 0.32, '0.810000': 0.25, '1.000000': 0.24 },
            start: { '0.000000': 0.34, '0.170000': 0.34, '0.215000': 0.68, '0.240000': 0.76, '0.300000': 0.28, '0.500000': 0.24, '0.694000': 0.3, '0.740000': 0.74, '0.810000': 0.36, '1.000000': 0.34 },
            mie_start: { '0.000000': 0.3, '0.170000': 0.3, '0.215000': 0.15, '0.240000': 0.12, '0.300000': 0.3, '0.500000': 0.32, '0.694000': 0.3, '0.740000': 0.14, '0.810000': 0.29, '1.000000': 0.3 },
            max: { '0.000000': 0.38, '0.170000': 0.38, '0.215000': 0.44, '0.240000': 0.48, '0.300000': 0.46, '0.500000': 0.5, '0.694000': 0.46, '0.740000': 0.48, '0.810000': 0.39, '1.000000': 0.38 },
          },
          rayleigh_strength: {
            '0.000000': Number((1.12 * rayleighScale).toFixed(2)),
            '0.215000': Number((0.62 * rayleighScale).toFixed(2)),
            '0.300000': Number((0.92 * rayleighScale).toFixed(2)),
            '0.694000': Number((0.92 * rayleighScale).toFixed(2)),
            '0.770000': Number((1.25 * rayleighScale).toFixed(2)),
            '1.000000': Number((1.12 * rayleighScale).toFixed(2)),
          },
          sun_mie_strength: {
            '0.000000': 0.22,
            '0.215000': 0.28,
            '0.300000': 0.0,
            '0.680000': 0.0,
            '0.760000': 0.28,
            '1.000000': 0.22,
          },
          moon_mie_strength: { '0.000000': 0.0, '0.300000': 1.4, '0.500000': 1.6, '0.700000': 1.2, '1.000000': 0.0 },
          sun_glare_shape: { '0.000000': 5.2, '0.215000': 2.8, '0.300000': 8.5, '0.740000': 4.8, '0.800000': 6.8, '1.000000': 5.2 },
          sky_zenith_color: {
            '0.000000': zenithDay,
            '0.215000': [Math.min(255, Math.round(zenithDay[0] * 1.1)), Math.min(255, Math.round(zenithDay[1] * 1.05)), Math.min(255, Math.round(zenithDay[2] * 1.05))],
            '0.300000': [12, 34, 88],
            '0.694000': [12, 34, 88],
            '0.760000': [Math.min(255, Math.round(zenithDay[0] * 1.05)), Math.min(255, Math.round(zenithDay[1] * 1.05)), zenithDay[2]],
            '1.000000': zenithDay,
          },
          sky_horizon_color: {
            '0.000000': horizonDay,
            '0.215000': sunsetTint,
            '0.300000': [24, 96, 188],
            '0.694000': [24, 96, 188],
            '0.760000': sunsetTint,
            '1.000000': horizonDay,
          },
        },
      },
      null,
      2,
    ),
  };
}

function makeColorGradingFile(
  path: string,
  identifier: string,
  contrast: number,
  saturation: number,
  kelvin: number,
): GeneratedFile {
  return {
    path,
    content: JSON.stringify(
      {
        format_version: '1.21.90',
        'minecraft:color_grading_settings': {
          description: { identifier },
          color_grading: {
            shadows: {
              enabled: true,
              shadowsMax: 0.62,
              contrast: [1.14, 1.14, 1.14],
              gain: [0.92, 0.93, 0.95],
              gamma: [2.42, 2.42, 2.42],
              offset: [0.0, 0.0, 0.0],
              saturation: [0.9, 0.9, 0.9],
            },
            midtones: {
              midtonesMax: 60,
              contrast: [contrast, contrast, contrast],
              gain: [1.08, 1.08, 1.08],
              gamma: [2.2, 2.2, 2.2],
              offset: [0.0, 0.0, 0.0],
              saturation: [saturation, saturation, saturation],
            },
            highlights: {
              enabled: true,
              highlightsMin: 20,
              contrast: [1.08, 1.08, 1.08],
              gain: [1.14, 1.11, 1.08],
              gamma: [2.1, 2.1, 2.1],
              offset: [0.0, 0.0, 0.0],
              saturation: [0.96, 0.96, 0.96],
            },
          },
          temperature: {
            enabled: true,
            temperature: kelvin,
            type: 'white_balance',
          },
          tone_mapping: { operator: 'aces' },
        },
      },
      null,
      2,
    ),
  };
}

function makeLightingFile(
  path: string,
  identifier: string,
  sunPeak: number,
  ambientLux: number,
  skyIntensity: number,
  sunTint: [number, number, number],
  ambientColor: [number, number, number] = [24, 28, 38],
): GeneratedFile {
  return {
    path,
    content: JSON.stringify(
      {
        format_version: '1.21.80',
        'minecraft:lighting_settings': {
          description: { identifier },
          directional_lights: {
            orbital: {
              sun: {
                illuminance: {
                  '0.000000': sunPeak,
                  '0.150000': Number((sunPeak * 0.82).toFixed(1)),
                  '0.190000': Number((sunPeak * 0.66).toFixed(1)),
                  '0.215000': Number((sunPeak * 0.4).toFixed(1)),
                  '0.235000': Number((sunPeak * 0.2).toFixed(1)),
                  '0.260000': 9.0,
                  '0.300000': 0.0,
                  '0.690000': 0.0,
                  '0.740000': 10.0,
                  '0.760000': Number((sunPeak * 0.2).toFixed(1)),
                  '0.785000': Number((sunPeak * 0.4).toFixed(1)),
                  '0.810000': Number((sunPeak * 0.66).toFixed(1)),
                  '0.840000': Number((sunPeak * 0.82).toFixed(1)),
                  '1.000000': sunPeak,
                },
                color: {
                  '0.000000': sunTint,
                  '0.150000': [255, 224, 182],
                  '0.190000': [255, 198, 144],
                  '0.215000': [255, 134, 64],
                  '0.235000': [255, 98, 36],
                  '0.260000': [240, 68, 20],
                  '0.300000': [0, 0, 0],
                  '0.690000': [0, 0, 0],
                  '0.740000': [238, 66, 20],
                  '0.760000': [255, 108, 34],
                  '0.785000': [255, 148, 76],
                  '0.810000': [255, 198, 122],
                  '0.840000': [255, 226, 186],
                  '1.000000': sunTint,
                },
              },
              moon: {
                illuminance: { '0.000000': 0.0, '0.280000': 1.0, '0.500000': 1.9, '0.720000': 1.0, '1.000000': 0.0 },
                color: { '0.000000': [110, 155, 240], '0.500000': [128, 170, 248], '1.000000': [110, 155, 240] },
              },
              orbital_offset_degrees: {
                '0.000000': 307.0,
                '0.215000': 320.0,
                '0.500000': 307.0,
                '0.827000': 320.0,
              },
            },
            flash: { illuminance: 0.9, color: [170, 175, 235] },
          },
          emissive: { desaturation: 0.08 },
          ambient: { color: ambientColor, illuminance: ambientLux },
          sky: { intensity: skyIntensity },
        },
      },
      null,
      2,
    ),
  };
}

export function generateFullBiomeAndPbrFiles(settings?: BtvSettingsState): GeneratedFile[] {
  const files: GeneratedFile[] = [];
  const baseSat = Number(settings?.saturation ?? 1.08);
  const baseContrast = Number(settings?.contrast ?? 1.12);
  const baseWarmth = Number(settings?.warmth ?? 0.04);
  const baseKelvin = Math.round(6500 - baseWarmth * 3000);
  const skyLux = Number(Math.min(1.4, Math.max(0.35, 0.44 * Number(settings?.skylightStrength ?? 1.05))).toFixed(2));
  const fogScale = Number(settings?.fogDensity ?? 1.0);
  const renderScale = Number(settings?.renderScale ?? 100);
  const luxBoost = renderScale >= 300 ? 1.55 : 1.0;

  // 16 additional official MCBVanillaResourcePack atmospherics (atmosphere.json is in bedrockExtras)
  const atmoVariants: Array<[string, string, [number, number, number], [number, number, number], [number, number, number], number]> = [
    ['atmospherics/basalt_deltas_atmospherics.json', 'btv:basalt_deltas_atmospherics', [66, 54, 58], [116, 86, 76], [158, 92, 66], 0.7],
    ['atmospherics/crimson_forest_atmospherics.json', 'btv:crimson_forest_atmospherics', [104, 34, 34], [156, 58, 48], [192, 86, 58], 0.75],
    ['atmospherics/desert_atmospherics.json', 'btv:desert_atmospherics', [36, 128, 212], [194, 214, 232], [255, 166, 108], 1.15],
    ['atmospherics/end_atmospherics.json', 'btv:end_atmospherics', [24, 18, 42], [58, 44, 96], [112, 84, 168], 0.55],
    ['atmospherics/hell_atmospherics.json', 'btv:hell_atmospherics', [88, 28, 22], [136, 46, 32], [182, 74, 42], 0.6],
    ['atmospherics/hot_atmospherics.json', 'btv:hot_atmospherics', [28, 122, 208], [188, 214, 236], [255, 160, 102], 1.1],
    ['atmospherics/ice_plains_spikes_atmospherics.json', 'btv:ice_plains_spikes_atmospherics', [24, 114, 204], [182, 218, 248], [255, 174, 146], 1.05],
    ['atmospherics/mangrove_swamp_atmospherics.json', 'btv:mangrove_swamp_atmospherics', [32, 102, 164], [158, 194, 186], [242, 162, 114], 0.95],
    ['atmospherics/mesa_atmospherics.json', 'btv:mesa_atmospherics', [34, 126, 208], [210, 208, 198], [255, 152, 98], 1.1],
    ['atmospherics/mushroom_island_atmospherics.json', 'btv:mushroom_island_atmospherics', [42, 106, 192], [182, 196, 232], [248, 168, 162], 0.95],
    ['atmospherics/pale_garden_atmospherics.json', 'btv:pale_garden_atmospherics', [58, 76, 104], [148, 164, 184], [196, 174, 162], 0.82],
    ['atmospherics/roofed_forest_atmospherics.json', 'btv:roofed_forest_atmospherics', [24, 104, 184], [158, 196, 224], [248, 156, 112], 0.95],
    ['atmospherics/soulsand_valley_atmospherics.json', 'btv:soulsand_valley_atmospherics', [34, 84, 96], [62, 124, 136], [96, 164, 172], 0.72],
    ['atmospherics/swampland_atmospherics.json', 'btv:swampland_atmospherics', [30, 102, 162], [156, 190, 182], [238, 156, 110], 0.92],
    ['atmospherics/warmish_atmospherics.json', 'btv:warmish_atmospherics', [24, 118, 206], [178, 214, 242], [255, 156, 106], 1.05],
    ['atmospherics/warped_forest_atmospherics.json', 'btv:warped_forest_atmospherics', [32, 94, 102], [68, 146, 148], [108, 188, 178], 0.75],
  ];
  for (const [p, id, z, h, s, r] of atmoVariants) {
    files.push(makeAtmosphereFile(p, id, z, h, s, r));
  }

  // 13 additional official MCBVanillaResourcePack color grading presets
  const cgVariants: Array<[string, string, number, number, number]> = [
    ['color_grading/cold_color_grading.json', 'btv:cold_color_grading', baseContrast, baseSat * 0.96, baseKelvin + 650],
    ['color_grading/coolish_color_grading.json', 'btv:coolish_color_grading', baseContrast, baseSat, baseKelvin + 350],
    ['color_grading/desert_color_grading.json', 'btv:desert_color_grading', baseContrast + 0.04, baseSat * 1.05, baseKelvin - 450],
    ['color_grading/hot_color_grading.json', 'btv:hot_color_grading', baseContrast + 0.06, baseSat * 1.08, baseKelvin - 650],
    ['color_grading/ice_plains_spikes_color_grading.json', 'btv:ice_plains_spikes_color_grading', baseContrast, baseSat * 0.95, baseKelvin + 800],
    ['color_grading/lush_caves_color_grading.json', 'btv:lush_caves_color_grading', baseContrast + 0.05, baseSat * 1.12, baseKelvin - 150],
    ['color_grading/mangrove_swamp_color_grading.json', 'btv:mangrove_swamp_color_grading', baseContrast, baseSat * 0.98, baseKelvin - 250],
    ['color_grading/mesa_color_grading.json', 'btv:mesa_color_grading', baseContrast + 0.04, baseSat * 1.1, baseKelvin - 550],
    ['color_grading/mushroom_island_color_grading.json', 'btv:mushroom_island_color_grading', baseContrast, baseSat * 1.04, baseKelvin + 150],
    ['color_grading/pale_garden_color_grading.json', 'btv:pale_garden_color_grading', baseContrast + 0.05, baseSat * 0.72, baseKelvin + 500],
    ['color_grading/roofed_forest_color_grading.json', 'btv:roofed_forest_color_grading', baseContrast + 0.03, baseSat * 0.98, baseKelvin + 100],
    ['color_grading/sculk_color_grading.json', 'btv:sculk_color_grading', baseContrast + 0.14, baseSat * 0.85, 8400],
    ['color_grading/swampland_color_grading.json', 'btv:swampland_color_grading', baseContrast, baseSat * 0.94, baseKelvin - 200],
    ['color_grading/warmish_color_grading.json', 'btv:warmish_color_grading', baseContrast + 0.02, baseSat * 1.04, baseKelvin - 300],
  ];
  for (const [p, id, c, s, k] of cgVariants) {
    files.push(makeColorGradingFile(p, id, Number(c.toFixed(2)), Number(s.toFixed(2)), k));
  }

  // 15 additional official MCBVanillaResourcePack lighting presets with dark neutral cave ambient
  const lightVariants: Array<[string, string, number, number, number, [number, number, number], [number, number, number]?]> = [
    ['lighting/cold_lighting.json', 'btv:cold_lighting', Math.round(126 * luxBoost), 0.14, skyLux, [238, 246, 255]],
    ['lighting/coolish_lighting.json', 'btv:coolish_lighting', Math.round(130 * luxBoost), 0.13, skyLux, [242, 248, 255]],
    ['lighting/deep_dark_lighting.json', 'btv:deep_dark_lighting', Math.round(88 * luxBoost), 0.09, Number((skyLux * 0.65).toFixed(2)), [204, 218, 242], [18, 22, 32]],
    ['lighting/desert_lighting.json', 'btv:desert_lighting', Math.round(145 * luxBoost), 0.15, skyLux, [255, 238, 204]],
    ['lighting/end_lighting.json', 'btv:end_lighting', 28, 0.24, 0.45, [202, 184, 255], [22, 18, 34]],
    ['lighting/hot_lighting.json', 'btv:hot_lighting', Math.round(142 * luxBoost), 0.15, skyLux, [255, 236, 198]],
    ['lighting/ice_plains_spikes_lighting.json', 'btv:ice_plains_spikes_lighting', Math.round(124 * luxBoost), 0.15, skyLux, [232, 244, 255]],
    ['lighting/mangrove_swamp_lighting.json', 'btv:mangrove_swamp_lighting', Math.round(116 * luxBoost), 0.12, skyLux, [242, 238, 218]],
    ['lighting/mesa_lighting.json', 'btv:mesa_lighting', Math.round(142 * luxBoost), 0.14, skyLux, [255, 232, 194]],
    ['lighting/mushroom_island_lighting.json', 'btv:mushroom_island_lighting', Math.round(122 * luxBoost), 0.14, skyLux, [246, 238, 252]],
    ['lighting/nether_lighting.json', 'btv:nether_lighting', 20, 0.28, 0.42, [255, 168, 128], [46, 20, 16]],
    ['lighting/pale_garden_lighting.json', 'btv:pale_garden_lighting', Math.round(96 * luxBoost), 0.11, Number((skyLux * 0.85).toFixed(2)), [218, 224, 235]],
    ['lighting/roofed_forest_lighting.json', 'btv:roofed_forest_lighting', Math.round(112 * luxBoost), 0.12, skyLux, [240, 242, 232]],
    ['lighting/swampland_lighting.json', 'btv:swampland_lighting', Math.round(114 * luxBoost), 0.12, skyLux, [238, 236, 216]],
    ['lighting/warmish_lighting.json', 'btv:warmish_lighting', Math.round(136 * luxBoost), 0.14, skyLux, [255, 240, 210]],
  ];
  for (const [p, id, sun, amb, sky, tint, ambColor] of lightVariants) {
    files.push(makeLightingFile(p, id, sun, amb, sky, tint, ambColor));
  }

  // Base biomes_client.json fallback for legacy surface water tints
  files.push({
    path: 'biomes_client.json',
    content: JSON.stringify(
      {
        biomes: {
          default: {
            water_surface_color: '#2898C4',
            water_surface_transparency: 0.3,
            water_fog_color: '#1778A6',
            water_fog_distance: 60,
          },
          warm_ocean: {
            water_surface_color: '#24B4D4',
            water_surface_transparency: 0.22,
            water_fog_color: '#1A8CB0',
            water_fog_distance: 72,
          },
          swampland: {
            water_surface_color: '#496E4B',
            water_surface_transparency: 0.56,
            water_fog_color: '#2F4830',
            water_fog_distance: 36,
          },
        },
      },
      null,
      2,
    ),
  });

  // 89 biomes/*.client_biome.json + 89 fogs/*.fog.json linked to 4 water profiles & biome underwater absorption
  for (const [slug, climate, waterColor = '#2898C4', waterOpacity = 0.32] of BIOME_LIST) {
    const sc = climateScatter(climate);
    const fogId = `btv:fog_${slug}`;
    const waterId = resolveBiomeWaterIdentifier(slug, climate);
    const airMaxDensity = Number(Math.min(0.65, Math.max(0.08, sc.airDensity * fogScale)).toFixed(3));
    const waterFogDist =
      waterId === 'btv:deep_ocean_water' ? 62.0 : waterId === 'btv:swamp_water' ? 32.0 : climate === 'ocean' ? 68.0 : 54.0;
    const waterVolDensity =
      waterId === 'btv:swamp_water'
        ? 0.24
        : waterId === 'btv:deep_ocean_water'
          ? 0.16
          : waterId === 'btv:calm_water'
            ? 0.08
            : climate === 'ocean'
              ? 0.11
              : 0.14;

    files.push({
      path: `fogs/${slug}.fog.json`,
      content: JSON.stringify(
        {
          format_version: '1.26.20',
          'minecraft:fog_settings': {
            description: { identifier: fogId },
            distance: {
              air: {
                fog_start: 0.54,
                fog_end: 0.99,
                fog_color: sc.fogColor,
                render_distance_type: 'render',
              },
              water: {
                fog_start: 0.0,
                fog_end: waterFogDist,
                fog_color: waterColor,
                render_distance_type: 'fixed',
                transition_fog: {
                  init_fog: {
                    fog_start: 0.0,
                    fog_end: 0.02,
                    fog_color: waterColor,
                    render_distance_type: 'fixed',
                  },
                  min_percent: 0.25,
                  mid_seconds: 5,
                  mid_percent: 0.6,
                  max_seconds: 18,
                },
              },
            },
            volumetric: {
              density: {
                air: {
                  max_density: airMaxDensity,
                  max_density_height: 62,
                  zero_density_height: 245,
                },
                water: {
                  max_density: waterVolDensity,
                  uniform: true,
                },
                weather: {
                  max_density: Math.min(0.75, Number((airMaxDensity * 1.4).toFixed(3))),
                  uniform: true,
                },
              },
              media_coefficients: {
                air: {
                  scattering: sc.airScatter,
                  absorption: sc.airAbsorb,
                },
                water: {
                  scattering: sc.waterScatter,
                  absorption: sc.waterAbsorb,
                },
                cloud: {
                  scattering: [0.09, 0.09, 0.09],
                  absorption: [0.085, 0.085, 0.085],
                },
              },
            },
          },
        },
        null,
        2,
      ),
    });

    const cgId = slug === 'deep_dark' ? 'btv:sculk_color_grading' : sc.cgId;
    const lightId = slug === 'deep_dark' ? 'btv:deep_dark_lighting' : sc.lightId;
    const foliageHex = slug === 'pale_garden' ? '#5c6557' : undefined;

    files.push({
      path: `biomes/${slug}.client_biome.json`,
      content: JSON.stringify(
        {
          format_version: '1.21.120',
          'minecraft:client_biome': {
            description: { identifier: `minecraft:${slug}` },
            components: {
              'minecraft:fog_appearance': { fog_identifier: fogId },
              'minecraft:water_appearance': {
                surface_color: waterColor,
                surface_opacity: waterOpacity,
              },
              ...(foliageHex
                ? {
                    'minecraft:foliage_appearance': { color: foliageHex },
                    'minecraft:grass_appearance': { color: foliageHex },
                  }
                : {}),
              'minecraft:atmosphere_identifier': { atmosphere_identifier: sc.atmoId },
              'minecraft:color_grading_identifier': { color_grading_identifier: cgId },
              'minecraft:lighting_identifier': { lighting_identifier: lightId },
              'minecraft:water_identifier': { water_identifier: waterId },
            },
          },
        },
        null,
        2,
      ),
    });
  }

  return files;
}
