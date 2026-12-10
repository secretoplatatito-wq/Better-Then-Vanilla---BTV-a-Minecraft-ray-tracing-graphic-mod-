import { BtvSettingsState } from '../lib/btvConfig';
import { GeneratedFile } from './fabricModFiles';

function buildFogJson(
  identifier: string,
  airStart: number,
  airEnd: number,
  airColor: string,
  waterEnd: number,
  waterColor: string,
  volumetricAirDensity?: number,
  volumetricZeroHeight?: number,
  weatherStart?: number,
  weatherEnd?: number,
  weatherColor?: string,
  volumetricWaterDensity?: number,
): string {
  const obj: Record<string, unknown> = {
    format_version: '1.26.20',
    'minecraft:fog_settings': {
      description: {
        identifier,
      },
      distance: {
        air: {
          fog_start: airStart,
          fog_end: airEnd,
          fog_color: airColor,
          render_distance_type: 'render',
        },
        water: {
          fog_start: 0.0,
          fog_end: waterEnd,
          fog_color: waterColor,
          render_distance_type: 'fixed',
          transition_fog: {
            init_fog: {
              fog_start: 0.65,
              fog_end: 0.95,
              fog_color: waterColor,
              render_distance_type: 'render',
            },
            min_percent: 0.25,
            mid_seconds: 4,
            mid_percent: 0.6,
            max_seconds: 24,
          },
        },
        ...(weatherStart !== undefined && weatherEnd !== undefined && weatherColor
          ? {
              weather: {
                fog_start: weatherStart,
                fog_end: weatherEnd,
                fog_color: weatherColor,
                render_distance_type: 'render',
              },
            }
          : {}),
      },
      ...(volumetricAirDensity !== undefined
        ? {
            volumetric: {
              density: {
                air: {
                  max_density: volumetricAirDensity,
                  zero_density_height: volumetricZeroHeight ?? 190,
                  max_density_height: 62,
                },
                ...(volumetricWaterDensity !== undefined
                  ? {
                      water: {
                        max_density: volumetricWaterDensity,
                        uniform: true,
                      },
                    }
                  : {}),
                weather: {
                  max_density: Math.min(0.6, Number((volumetricAirDensity * 1.8).toFixed(3))),
                  zero_density_height: 220,
                  max_density_height: 60,
                },
              },
            },
          }
        : {}),
    },
  };
  return JSON.stringify(obj, null, 2);
}

export function buildVibrantAtmosphericsJson(warningMultiplier = 1.0): string {
  // Smooth 12-stop sunrise/noon/sunset/night Rayleigh/Mie scattering with non-inverted horizon stops
  const mieBoost = Math.min(0.42, Number((0.21 * warningMultiplier).toFixed(2)));
  const rayScale = Math.min(1.38, warningMultiplier);
  const rayBoost = Math.min(1.65, Number((1.1 * rayScale).toFixed(2)));
  return JSON.stringify(
    {
      format_version: '1.21.40',
      'minecraft:atmosphere_settings': {
        description: {
          identifier: 'btv:vibrant_atmosphere',
        },
        horizon_blend_stops: {
          min: {
            '0.000000': 0.24,
            '0.170000': 0.24,
            '0.215000': 0.28,
            '0.240000': 0.31,
            '0.255000': 0.33,
            '0.300000': 0.2,
            '0.500000': 0.18,
            '0.694000': 0.2,
            '0.740000': 0.32,
            '0.765000': 0.31,
            '0.810000': 0.25,
            '1.000000': 0.24,
          },
          start: {
            '0.000000': 0.34,
            '0.170000': 0.34,
            '0.215000': 0.68,
            '0.240000': 0.76,
            '0.255000': 0.72,
            '0.300000': 0.28,
            '0.500000': 0.24,
            '0.694000': 0.3,
            '0.740000': 0.74,
            '0.765000': 0.82,
            '0.810000': 0.36,
            '1.000000': 0.34,
          },
          mie_start: {
            '0.000000': 0.3,
            '0.170000': 0.3,
            '0.215000': 0.15,
            '0.240000': 0.12,
            '0.255000': 0.13,
            '0.300000': 0.3,
            '0.500000': 0.32,
            '0.694000': 0.3,
            '0.740000': 0.14,
            '0.765000': 0.13,
            '0.810000': 0.29,
            '1.000000': 0.3,
          },
          max: {
            '0.000000': 0.38,
            '0.170000': 0.38,
            '0.215000': 0.44,
            '0.240000': 0.48,
            '0.255000': 0.46,
            '0.300000': 0.46,
            '0.500000': 0.5,
            '0.694000': 0.46,
            '0.740000': 0.48,
            '0.765000': 0.47,
            '0.810000': 0.39,
            '1.000000': 0.38,
          },
        },
        rayleigh_strength: {
          '0.000000': rayBoost,
          '0.170000': Number((1.05 * rayScale).toFixed(2)),
          '0.215000': Number((0.56 * rayScale).toFixed(2)),
          '0.250000': Number((0.68 * rayScale).toFixed(2)),
          '0.300000': Number((0.88 * rayScale).toFixed(2)),
          '0.694000': Number((0.88 * rayScale).toFixed(2)),
          '0.740000': Number((0.62 * rayScale).toFixed(2)),
          '0.770000': Number((1.22 * rayScale).toFixed(2)),
          '0.810000': Number((1.06 * rayScale).toFixed(2)),
          '1.000000': rayBoost,
        },
        sun_mie_strength: {
          '0.000000': mieBoost,
          '0.190000': mieBoost,
          '0.215000': Math.min(0.42, Number((mieBoost * 1.15).toFixed(2))),
          '0.260000': Math.min(0.42, Number((mieBoost * 1.1).toFixed(2))),
          '0.300000': 0.0,
          '0.680000': 0.0,
          '0.740000': Math.min(0.42, Number((mieBoost * 1.15).toFixed(2))),
          '0.780000': mieBoost,
          '1.000000': mieBoost,
        },
        moon_mie_strength: {
          '0.000000': 0.0,
          '0.270000': 1.2,
          '0.300000': 1.5,
          '0.500000': 1.8,
          '0.700000': 1.3,
          '0.740000': 0.4,
          '1.000000': 0.0,
        },
        sun_glare_shape: {
          '0.000000': 5.0,
          '0.190000': 4.4,
          '0.215000': 2.6,
          '0.260000': 3.4,
          '0.300000': 9.0,
          '0.690000': 9.0,
          '0.740000': 4.4,
          '0.800000': 6.4,
          '1.000000': 5.0,
        },
        sky_zenith_color: {
          '0.000000': [16, 108, 202],
          '0.190000': [24, 118, 214],
          '0.215000': [88, 148, 246],
          '0.245000': [98, 134, 178],
          '0.300000': [8, 30, 82],
          '0.694000': [8, 30, 82],
          '0.760000': [66, 150, 248],
          '0.810000': [22, 114, 210],
          '1.000000': [16, 108, 202],
        },
        sky_horizon_color: {
          '0.000000': [156, 214, 252],
          '0.190000': [172, 204, 244],
          '0.215000': [255, 132, 96],
          '0.245000': [255, 142, 118],
          '0.300000': [16, 78, 168],
          '0.694000': [16, 78, 168],
          '0.760000': [255, 132, 96],
          '0.810000': [166, 206, 248],
          '1.000000': [156, 214, 252],
        },
      },
    },
    null,
    2,
  );
}

export function buildVibrantLightingJson(settings?: BtvSettingsState, luxMultiplier = 1.0): string {
  // Smooth 14-stop sunrise/golden-hour/noon/sunset/night lighting curve + dark neutral underground ambient [24, 28, 38]
  const skylight = Number(settings?.skylightStrength ?? 1.05);
  const skyIntensity = Number(Math.min(1.25, Math.max(0.36, 0.46 * skylight)).toFixed(2));
  const ambientLux = Number(Math.min(0.24, Math.max(0.11, 0.14 * Math.min(1.3, luxMultiplier * 0.8))).toFixed(2));
  const sunNoon = Number((132.0 * luxMultiplier).toFixed(1));
  const sunMorning = Number((108.0 * luxMultiplier).toFixed(1));
  const sunLateAfternoon = Number((88.0 * luxMultiplier).toFixed(1));
  const sunHorizon = Number((52.0 * luxMultiplier).toFixed(1));
  const sunGolden = Number((26.0 * luxMultiplier).toFixed(1));
  const sunTwilight = Number((10.0 * luxMultiplier).toFixed(1));

  return JSON.stringify(
    {
      format_version: '1.21.80',
      'minecraft:lighting_settings': {
        description: {
          identifier: 'btv:vibrant_lighting',
        },
        directional_lights: {
          orbital: {
            sun: {
              illuminance: {
                '0.000000': sunNoon,
                '0.150000': sunMorning,
                '0.190000': sunLateAfternoon,
                '0.215000': sunHorizon,
                '0.235000': sunGolden,
                '0.255000': sunTwilight,
                '0.300000': 0.0,
                '0.690000': 0.0,
                '0.740000': sunTwilight,
                '0.760000': sunGolden,
                '0.785000': sunHorizon,
                '0.810000': sunLateAfternoon,
                '0.840000': sunMorning,
                '1.000000': sunNoon,
              },
              color: {
                '0.000000': [255, 241, 212],
                '0.150000': [255, 224, 182],
                '0.190000': [255, 198, 144],
                '0.215000': [255, 134, 64],
                '0.235000': [255, 98, 36],
                '0.255000': [240, 68, 20],
                '0.300000': [0, 0, 0],
                '0.690000': [0, 0, 0],
                '0.740000': [238, 66, 20],
                '0.760000': [255, 108, 34],
                '0.785000': [255, 148, 76],
                '0.810000': [255, 198, 122],
                '0.840000': [255, 226, 186],
                '1.000000': [255, 241, 212],
              },
            },
            moon: {
              illuminance: {
                '0.000000': 0.0,
                '0.280000': 1.0,
                '0.500000': 1.9,
                '0.720000': 1.0,
                '1.000000': 0.0,
              },
              color: {
                '0.000000': [110, 155, 240],
                '0.500000': [128, 170, 248],
                '1.000000': [110, 155, 240],
              },
            },
            orbital_offset_degrees: {
              '0.000000': 307.0,
              '0.215000': 320.0,
              '0.500000': 307.0,
              '0.827000': 320.0,
            },
          },
          flash: {
            illuminance: 0.9,
            color: [170, 175, 235],
          },
        },
        emissive: {
          desaturation: 0.08,
        },
        ambient: {
          color: [24, 28, 38],
          illuminance: ambientLux,
        },
        sky: {
          intensity: skyIntensity,
        },
      },
    },
    null,
    2,
  );
}

export function buildLocalLightingJson(): string {
  // Official Mojang 1.21.120 local_lighting spec: only light_color ([R, G, B]) and light_type ('point_light' | 'static_light').
  // Directional-faced blocks (minecraft:lit_pumpkin, lit_furnace, lit_blast_furnace, lit_smoker) deliberately use 'static_light'
  // so they do not blast unoccluded 360° point light behind the carved pumpkin/furnace housing.
  const pointLight = (rgb: [number, number, number]) => ({
    light_color: rgb,
    light_type: 'point_light',
  });
  const staticLight = (rgb: [number, number, number]) => ({
    light_color: rgb,
    light_type: 'static_light',
  });

  return JSON.stringify(
    {
      format_version: '1.21.120',
      'minecraft:local_light_settings': {
        'minecraft:torch': pointLight([255, 132, 42]),
        'minecraft:wall_torch': pointLight([255, 132, 42]),
        'minecraft:soul_torch': pointLight([46, 204, 248]),
        'minecraft:soul_wall_torch': pointLight([46, 204, 248]),
        'minecraft:redstone_torch': pointLight([245, 54, 42]),
        'minecraft:copper_torch': pointLight([72, 235, 138]),
        'minecraft:colored_torch_blue': pointLight([50, 123, 250]),
        'minecraft:colored_torch_green': pointLight([83, 250, 50]),
        'minecraft:colored_torch_purple': pointLight([184, 50, 250]),
        'minecraft:colored_torch_red': pointLight([250, 45, 45]),
        'minecraft:lantern': pointLight([255, 152, 56]),
        'minecraft:soul_lantern': pointLight([52, 198, 245]),
        'minecraft:copper_lantern': pointLight([72, 232, 134]),
        'minecraft:waxed_copper_lantern': pointLight([72, 232, 134]),
        'minecraft:exposed_copper_lantern': pointLight([66, 204, 128]),
        'minecraft:waxed_exposed_copper_lantern': pointLight([66, 204, 128]),
        'minecraft:weathered_copper_lantern': pointLight([52, 186, 120]),
        'minecraft:waxed_weathered_copper_lantern': pointLight([52, 186, 120]),
        'minecraft:oxidized_copper_lantern': pointLight([38, 156, 114]),
        'minecraft:waxed_oxidized_copper_lantern': pointLight([38, 156, 114]),
        'minecraft:end_rod': pointLight([242, 236, 250]),
        'minecraft:magma': staticLight([195, 74, 18]),
        'minecraft:crying_obsidian': staticLight([152, 68, 240]),
        'minecraft:lava': staticLight([255, 96, 18]),
        'minecraft:flowing_lava': staticLight([255, 96, 18]),
        'minecraft:fire': staticLight([255, 148, 64]),
        'minecraft:soul_fire': staticLight([48, 182, 255]),
        'minecraft:lit_pumpkin': staticLight([255, 118, 24]),
        'minecraft:lit_furnace': staticLight([255, 138, 46]),
        'minecraft:lit_blast_furnace': staticLight([255, 162, 64]),
        'minecraft:lit_smoker': staticLight([255, 126, 32]),
        'minecraft:glowstone': staticLight([250, 212, 126]),
        'minecraft:sea_lantern': staticLight([146, 238, 228]),
        'minecraft:sea_pickle': staticLight([94, 225, 94]),
        'minecraft:shroomlight': staticLight([255, 164, 86]),
        'minecraft:lit_redstone_lamp': staticLight([248, 198, 92]),
        'minecraft:copper_bulb': staticLight([245, 158, 72]),
        'minecraft:waxed_copper_bulb': staticLight([245, 158, 72]),
        'minecraft:exposed_copper_bulb': staticLight([224, 142, 66]),
        'minecraft:waxed_exposed_copper_bulb': staticLight([224, 142, 66]),
        'minecraft:weathered_copper_bulb': staticLight([176, 152, 88]),
        'minecraft:waxed_weathered_copper_bulb': staticLight([176, 152, 88]),
        'minecraft:oxidized_copper_bulb': staticLight([98, 196, 162]),
        'minecraft:waxed_oxidized_copper_bulb': staticLight([98, 196, 162]),
        'minecraft:campfire': pointLight([255, 126, 36]),
        'minecraft:soul_campfire': pointLight([46, 186, 252]),
        'minecraft:ochre_froglight': staticLight([252, 224, 148]),
        'minecraft:verdant_froglight': staticLight([164, 248, 184]),
        'minecraft:pearlescent_froglight': staticLight([240, 188, 252]),
        'minecraft:beacon': staticLight([154, 244, 255]),
        'minecraft:conduit': pointLight([140, 238, 252]),
        'minecraft:respawn_anchor': staticLight([172, 92, 255]),
        'minecraft:ender_chest': staticLight([78, 220, 178]),
        'minecraft:enchanting_table': staticLight([46, 164, 248]),
        'minecraft:brewing_stand': staticLight([246, 148, 34]),
        'minecraft:dragon_egg': staticLight([123, 43, 163]),
        'minecraft:end_portal_frame': staticLight([172, 232, 138]),
        'minecraft:end_portal': staticLight([105, 255, 217]),
        'minecraft:end_gateway': staticLight([158, 255, 239]),
        'minecraft:portal': staticLight([148, 36, 245]),
        'minecraft:sculk_catalyst': staticLight([18, 146, 176]),
        'minecraft:sculk_sensor': staticLight([16, 110, 142]),
        'minecraft:sculk_shrieker': staticLight([39, 155, 163]),
        'minecraft:calibrated_sculk_sensor': staticLight([162, 96, 240]),
        'minecraft:creaking_heart': staticLight([230, 115, 48]),
        'minecraft:resin_clump': staticLight([192, 113, 44]),
        'minecraft:firefly_bush': pointLight([219, 204, 66]),
        'minecraft:light_block': pointLight([255, 232, 184]),
        'minecraft:trial_spawner': staticLight([192, 139, 59]),
        'minecraft:vault': staticLight([241, 185, 88]),
        'minecraft:candle': pointLight([255, 172, 54]),
        'minecraft:white_candle': pointLight([240, 240, 240]),
        'minecraft:orange_candle': pointLight([255, 114, 20]),
        'minecraft:magenta_candle': pointLight([220, 62, 220]),
        'minecraft:light_blue_candle': pointLight([108, 186, 255]),
        'minecraft:yellow_candle': pointLight([255, 220, 42]),
        'minecraft:lime_candle': pointLight([116, 245, 36]),
        'minecraft:pink_candle': pointLight([255, 132, 186]),
        'minecraft:gray_candle': pointLight([96, 96, 96]),
        'minecraft:light_gray_candle': pointLight([168, 168, 168]),
        'minecraft:cyan_candle': pointLight([24, 186, 186]),
        'minecraft:purple_candle': pointLight([148, 42, 248]),
        'minecraft:blue_candle': pointLight([42, 76, 248]),
        'minecraft:brown_candle': pointLight([132, 72, 34]),
        'minecraft:green_candle': pointLight([32, 138, 32]),
        'minecraft:red_candle': pointLight([245, 38, 38]),
        'minecraft:black_candle': pointLight([48, 44, 56]),
        'minecraft:candle_cake': pointLight([232, 152, 48]),
        'minecraft:white_candle_cake': pointLight([220, 220, 220]),
        'minecraft:orange_candle_cake': pointLight([232, 102, 20]),
        'minecraft:magenta_candle_cake': pointLight([202, 56, 202]),
        'minecraft:light_blue_candle_cake': pointLight([94, 168, 232]),
        'minecraft:yellow_candle_cake': pointLight([232, 198, 38]),
        'minecraft:lime_candle_cake': pointLight([104, 224, 34]),
        'minecraft:pink_candle_cake': pointLight([232, 118, 168]),
        'minecraft:gray_candle_cake': pointLight([88, 88, 88]),
        'minecraft:light_gray_candle_cake': pointLight([152, 152, 152]),
        'minecraft:cyan_candle_cake': pointLight([24, 168, 168]),
        'minecraft:purple_candle_cake': pointLight([132, 38, 224]),
        'minecraft:blue_candle_cake': pointLight([38, 70, 224]),
        'minecraft:brown_candle_cake': pointLight([122, 66, 34]),
        'minecraft:green_candle_cake': pointLight([32, 126, 32]),
        'minecraft:red_candle_cake': pointLight([224, 36, 36]),
        'minecraft:black_candle_cake': pointLight([46, 42, 52]),
        'minecraft:amethyst_cluster': pointLight([192, 84, 248]),
        'minecraft:large_amethyst_bud': pointLight([176, 82, 224]),
        'minecraft:medium_amethyst_bud': pointLight([158, 78, 204]),
        'minecraft:small_amethyst_bud': pointLight([140, 74, 186]),
        'minecraft:budding_amethyst': staticLight([148, 74, 198]),
        'minecraft:glow_lichen': staticLight([64, 178, 134]),
        'minecraft:cave_vines_head_with_berries': staticLight([248, 188, 72]),
        'minecraft:cave_vines_body_with_berries': staticLight([248, 184, 64]),
        'minecraft:diamond_ore': staticLight([58, 212, 224]),
        'minecraft:deepslate_diamond_ore': staticLight([58, 212, 224]),
        'minecraft:redstone_ore': staticLight([212, 42, 36]),
        'minecraft:lit_redstone_ore': staticLight([225, 34, 34]),
        'minecraft:deepslate_redstone_ore': staticLight([212, 42, 36]),
        'minecraft:lit_deepslate_redstone_ore': staticLight([225, 34, 34]),
        'minecraft:emerald_ore': staticLight([48, 218, 96]),
        'minecraft:deepslate_emerald_ore': staticLight([48, 218, 96]),
      },
    },
    null,
    2,
  );
}

export function buildVibrantColorGradingJson(settings?: BtvSettingsState): string {
  // Matches Mojang/bedrock-samples color_grading.json schema (1.21.90) with balanced shadow/midtone/highlight curves + ACES
  const sat = Number(settings?.saturation ?? 1.06);
  const contrast = Number(settings?.contrast ?? 1.12);
  const warmth = Number(settings?.warmth ?? 0.04);
  const kelvin = Math.round(6200 - warmth * 2800);

  return JSON.stringify(
    {
      format_version: '1.21.90',
      'minecraft:color_grading_settings': {
        description: {
          identifier: 'btv:vibrant_color_grading',
        },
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
            saturation: [sat, sat, sat],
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
        tone_mapping: {
          operator: 'aces',
        },
      },
    },
    null,
    2,
  );
}

export function buildSubpackColorGradingJson(
  tier: 'potato' | 'low' | 'medium' | 'high' | 'ultra' | 'max' | 'warning',
  settings?: BtvSettingsState,
): string {
  const baseSat = Number(settings?.saturation ?? 1.06);
  const baseContrast = Number(settings?.contrast ?? 1.12);
  const warmth = Number(settings?.warmth ?? 0.04);
  const kelvin = Math.round(6200 - warmth * 2800);

  // Lightweight reinhard_luminance profile for Potato/Performance tiers (adapted from Water Normals V2 performance subpack)
  if (tier === 'potato' || tier === 'low') {
    const c = tier === 'potato' ? 1.03 : 1.06;
    const s = tier === 'potato' ? 1.02 : 1.05;
    return JSON.stringify(
      {
        format_version: '1.21.90',
        'minecraft:color_grading_settings': {
          description: { identifier: 'btv:vibrant_color_grading' },
          color_grading: {
            midtones: {
              contrast: [c, c, c],
              gain: [1.0, 1.0, 1.0],
              gamma: [2.2, 2.2, 2.2],
              offset: [0.0, 0.0, 0.0],
              saturation: [s, s, s],
            },
          },
          temperature: {
            enabled: true,
            temperature: kelvin,
            type: 'white_balance',
          },
          tone_mapping: {
            operator: 'reinhard_luminance',
          },
        },
      },
      null,
      2,
    );
  }

  const boostMap: Record<'medium' | 'high' | 'ultra' | 'max' | 'warning', [number, number]> = {
    medium: [baseContrast, baseSat],
    high: [Number((baseContrast + 0.03).toFixed(2)), Number((baseSat + 0.03).toFixed(2))],
    ultra: [Number((baseContrast + 0.06).toFixed(2)), Number((baseSat + 0.06).toFixed(2))],
    max: [Number((baseContrast + 0.08).toFixed(2)), Number((baseSat + 0.08).toFixed(2))],
    warning: [Number((baseContrast + 0.14).toFixed(2)), Number((baseSat + 0.14).toFixed(2))],
  };
  const [contrast, sat] = boostMap[tier];

  return JSON.stringify(
    {
      format_version: '1.21.90',
      'minecraft:color_grading_settings': {
        description: {
          identifier: 'btv:vibrant_color_grading',
        },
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
            saturation: [sat, sat, sat],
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
        tone_mapping: {
          operator: 'aces',
        },
      },
    },
    null,
    2,
  );
}

export function buildFullClientBiomeJson(
  biomeId: string,
  fogId: string,
  waterSurfaceColor: string,
  waterOpacity: number,
  waterId = 'btv:default_water',
  foliageColor?: string,
): string {
  // Links all 4 Vibrant Visuals subsystem identifiers per Mojang 1.21.120+ client_biome spec
  return JSON.stringify(
    {
      format_version: '1.21.120',
      'minecraft:client_biome': {
        description: {
          identifier: biomeId,
        },
        components: {
          'minecraft:fog_appearance': {
            fog_identifier: fogId,
          },
          'minecraft:water_appearance': {
            surface_color: waterSurfaceColor,
            surface_opacity: waterOpacity,
          },
          ...(foliageColor
            ? {
                'minecraft:foliage_appearance': { color: foliageColor },
                'minecraft:grass_appearance': { color: foliageColor },
              }
            : {}),
          'minecraft:atmosphere_identifier': {
            atmosphere_identifier: 'btv:vibrant_atmosphere',
          },
          'minecraft:color_grading_identifier': {
            color_grading_identifier: 'btv:vibrant_color_grading',
          },
          'minecraft:lighting_identifier': {
            lighting_identifier: 'btv:vibrant_lighting',
          },
          'minecraft:water_identifier': {
            water_identifier: waterId,
          },
        },
      },
    },
    null,
    2,
  );
}

export function generateBedrockFogTiers(airDensity: number, zeroHeight: number): GeneratedFile[] {
  return [
    {
      path: 'fogs/btv_potato_light.fog.json',
      content: buildFogJson('btv:potato_light', 0.72, 0.99, '#BED6EC', 72.0, '#1B86B4', 0.008, 140, undefined, undefined, undefined, 0.08),
    },
    {
      path: 'fogs/btv_overworld_light.fog.json',
      content: buildFogJson(
        'btv:overworld_light',
        0.62,
        0.98,
        '#BCD6EE',
        66.0,
        '#1980AE',
        Number(Math.max(0.04, airDensity * 0.55).toFixed(3)),
        zeroHeight,
        0.32,
        0.86,
        '#6E7E94',
        0.1,
      ),
    },
    {
      path: 'fogs/btv_overworld_fog.fog.json',
      content: buildFogJson(
        'btv:overworld_atmosphere',
        0.48,
        0.96,
        '#B6D2EA',
        60.0,
        '#1778A6',
        airDensity,
        zeroHeight,
        0.22,
        0.8,
        '#64748B',
        0.14,
      ),
    },
    {
      path: 'fogs/btv_overworld_dense.fog.json',
      content: buildFogJson(
        'btv:overworld_dense',
        0.3,
        0.9,
        '#A9C6E0',
        52.0,
        '#146E98',
        Number(Math.min(0.45, airDensity * 1.45).toFixed(3)),
        zeroHeight + 16,
        0.16,
        0.72,
        '#57687B',
        0.16,
      ),
    },
    {
      path: 'fogs/btv_overworld_cinematic.fog.json',
      content: buildFogJson(
        'btv:overworld_cinematic',
        0.2,
        0.84,
        '#9FBCD9',
        46.0,
        '#12648C',
        Number(Math.min(0.55, airDensity * 1.85).toFixed(3)),
        235,
        0.12,
        0.64,
        '#4C5E73',
        0.18,
      ),
    },
    {
      path: 'fogs/btv_overworld_warning.fog.json',
      content: buildFogJson(
        'btv:overworld_warning',
        0.12,
        0.74,
        '#8EB4D8',
        42.0,
        '#0F5A82',
        Number(Math.min(0.95, airDensity * 3.1).toFixed(3)),
        280,
        0.08,
        0.54,
        '#3D4E63',
        0.22,
      ),
    },
    {
      path: 'fogs/btv_morning_mist.fog.json',
      content: buildFogJson(
        'btv:morning_mist',
        0.24,
        0.86,
        '#E2CBB8',
        56.0,
        '#1B7B9E',
        Number(Math.min(0.45, airDensity * 1.65).toFixed(3)),
        136,
        undefined,
        undefined,
        undefined,
        0.14,
      ),
    },
    {
      path: 'fogs/btv_rain_storm.fog.json',
      content: buildFogJson(
        'btv:rain_storm',
        0.16,
        0.74,
        '#58687A',
        48.0,
        '#166282',
        0.44,
        210,
        0.1,
        0.64,
        '#475569',
        0.18,
      ),
    },
    {
      path: 'fogs/btv_nether_fog.fog.json',
      content: buildFogJson('btv:nether_atmosphere', 0.15, 0.88, '#4C1D16', 24.0, '#782616'),
    },
    {
      path: 'fogs/btv_end_fog.fog.json',
      content: buildFogJson('btv:end_atmosphere', 0.2, 0.92, '#161124', 32.0, '#2C1E4A'),
    },
  ];
}

function buildParticleJson(
  identifier: string,
  maxParticles: number,
  maxLifetime: number,
  size: number,
  color: [number, number, number, number],
  accel: [number, number, number],
  uvCoords: [number, number],
  material: 'particles_blend' | 'particles_add' = 'particles_blend',
): string {
  // Uses Mojang vanilla textures/particle/particles atlas (1.10.0 spec) so zero missing textures
  return JSON.stringify(
    {
      format_version: '1.10.0',
      particle_effect: {
        description: {
          identifier,
          basic_render_parameters: {
            material,
            texture: 'textures/particle/particles',
          },
        },
        components: {
          'minecraft:emitter_rate_instant': {
            num_particles: maxParticles,
          },
          'minecraft:emitter_lifetime_once': {
            active_time: 1.0,
          },
          'minecraft:emitter_shape_box': {
            half_dimensions: [2.2, 1.2, 2.2],
            direction: 'outwards',
          },
          'minecraft:particle_lifetime_expression': {
            max_lifetime: maxLifetime,
          },
          'minecraft:particle_initial_speed': 0.22,
          'minecraft:particle_motion_dynamic': {
            linear_acceleration: accel,
            linear_drag_coefficient: 1.4,
          },
          'minecraft:particle_appearance_billboard': {
            size: [size, size],
            facing_camera_mode: 'rotate_xyz',
            uv: {
              texture_width: 128,
              texture_height: 128,
              uv: uvCoords,
              uv_size: [8, 8],
            },
          },
          'minecraft:particle_appearance_tinting': {
            color,
          },
        },
      },
    },
    null,
    2,
  );
}

export function generateBedrockParticleFiles(): GeneratedFile[] {
  return [
    {
      path: 'particles/btv_sunbeam_motes.particle.json',
      content: buildParticleJson(
        'btv:sunbeam_motes',
        4,
        3.2,
        0.065,
        [1.0, 0.94, 0.72, 0.55],
        [0.02, 0.05, 0.01],
        [0, 0],
        'particles_add',
      ),
    },
    {
      path: 'particles/btv_water_sparkle.particle.json',
      content: buildParticleJson(
        'btv:water_sparkle',
        4,
        1.4,
        0.075,
        [0.72, 0.95, 1.0, 0.78],
        [0.0, 0.12, 0.0],
        [16, 24],
        'particles_add',
      ),
    },
    {
      path: 'particles/btv_torch_embers.particle.json',
      content: buildParticleJson(
        'btv:torch_embers',
        3,
        1.8,
        0.055,
        [1.0, 0.56, 0.14, 0.85],
        [0.05, 0.35, 0.05],
        [0, 24],
        'particles_add',
      ),
    },
    {
      path: 'particles/btv_valley_mist.particle.json',
      content: buildParticleJson(
        'btv:valley_mist',
        3,
        4.2,
        0.38,
        [0.86, 0.93, 1.0, 0.2],
        [0.08, 0.02, 0.04],
        [56, 0],
        'particles_blend',
      ),
    },
    {
      path: 'particles/btv_night_fireflies.particle.json',
      content: buildParticleJson(
        'btv:night_fireflies',
        3,
        3.6,
        0.07,
        [0.72, 1.0, 0.38, 0.88],
        [0.08, 0.06, -0.06],
        [8, 24],
        'particles_add',
      ),
    },
    {
      path: 'particles/btv_jack_o_lantern_beam.particle.json',
      content: JSON.stringify(
        {
          format_version: '1.10.0',
          particle_effect: {
            description: {
              identifier: 'btv:jack_o_lantern_beam',
              basic_render_parameters: {
                material: 'particles_add',
                texture: 'textures/particle/particles',
              },
            },
            components: {
              'minecraft:emitter_rate_instant': {
                num_particles: 3,
              },
              'minecraft:emitter_lifetime_once': {
                active_time: 0.9,
              },
              'minecraft:emitter_shape_box': {
                half_dimensions: [0.18, 0.16, 0.18],
                direction: 'outwards',
              },
              'minecraft:particle_lifetime_expression': {
                max_lifetime: 0.95,
              },
              'minecraft:particle_initial_speed': 0.06,
              'minecraft:particle_motion_dynamic': {
                linear_acceleration: [0.0, 0.02, 0.0],
                linear_drag_coefficient: 2.2,
              },
              'minecraft:particle_appearance_billboard': {
                size: [0.16, 0.16],
                facing_camera_mode: 'rotate_xyz',
                uv: {
                  texture_width: 128,
                  texture_height: 128,
                  uv: [0, 0],
                  uv_size: [8, 8],
                },
              },
              'minecraft:particle_appearance_tinting': {
                color: [1.0, 0.62, 0.18, 0.28],
              },
            },
          },
        },
        null,
        2,
      ),
    },
  ];
}

export function generateBedrockMcfunctions(): GeneratedFile[] {
  return [
    {
      path: 'functions/btv/apply_potato.mcfunction',
      content: `# Better Than Vanilla - Potato / Battery Saver Fog Profile
fog @s remove btv_dynamic_fog
fog @s push btv:potato_light btv_dynamic_fog
tellraw @s {"rawtext":[{"text":"§e[BTV Function] Applied Potato Light fog (60 FPS battery saver)."}]}
`,
    },
    {
      path: 'functions/btv/apply_performance.mcfunction',
      content: `# Better Than Vanilla - Android Mobile Performance Preset
fog @s remove btv_dynamic_fog
fog @s push btv:overworld_light btv_dynamic_fog
tellraw @s {"rawtext":[{"text":"§a[BTV Function] Applied Performance mobile preset (light fog, muted reflections, 60 FPS target)."}]}
`,
    },
    {
      path: 'functions/btv/apply_balanced.mcfunction',
      content: `# Better Than Vanilla - Balanced Overworld Atmosphere
fog @s remove btv_dynamic_fog
fog @s push btv:overworld_atmosphere btv_dynamic_fog
particle btv:sunbeam_motes ~ ~1.5 ~
tellraw @s {"rawtext":[{"text":"§a[BTV Function] Applied Balanced Overworld atmosphere + sunbeam motes."}]}
`,
    },
    {
      path: 'functions/btv/apply_high_quality.mcfunction',
      content: `# Better Than Vanilla - High Quality Mobile PBR & Water Preset
fog @s remove btv_dynamic_fog
fog @s push btv:overworld_dense btv_dynamic_fog
particle btv:sunbeam_motes ~ ~1.5 ~
particle btv:water_sparkle ~1 ~1.2 ~1
tellraw @s {"rawtext":[{"text":"§b[BTV Function] Applied High Quality mobile preset (dense fog, 2048px shadows, 18-octave water)."}]}
`,
    },
    {
      path: 'functions/btv/apply_ultra.mcfunction',
      content: `# Better Than Vanilla - Ultra Cinematic Atmosphere & Particles
fog @s remove btv_dynamic_fog
fog @s push btv:overworld_cinematic btv_dynamic_fog
particle btv:sunbeam_motes ~ ~1.5 ~
particle btv:valley_mist ~ ~0.6 ~
tellraw @s {"rawtext":[{"text":"§b[BTV Function] Applied Ultra Cinematic fog + atmospheric particles."}]}
`,
    },
    {
      path: 'functions/btv/clear_fog.mcfunction',
      content: `# Better Than Vanilla - Clear Active Custom Fog
fog @s remove btv_dynamic_fog
tellraw @s {"rawtext":[{"text":"§7[BTV Function] Cleared BTV fog overrides."}]}
`,
    },
    {
      path: 'functions/btv/particles_showcase.mcfunction',
      content: `# Better Than Vanilla - Spawn All 5 BTV Ambient Particles
particle btv:sunbeam_motes ~ ~1.8 ~
particle btv:water_sparkle ~1 ~1.2 ~1
particle btv:torch_embers ~-1 ~1.3 ~1
particle btv:valley_mist ~ ~0.5 ~
particle btv:night_fireflies ~ ~1.6 ~-1
playsound random.orb @s ~ ~ ~ 0.9 1.3
tellraw @s {"rawtext":[{"text":"§a[BTV Function] Spawned BTV ambient particle showcase."}]}
`,
    },
    {
      path: 'functions/btv/status.mcfunction',
      content: `# Better Than Vanilla - Quick Item & Command Help
tellraw @s {"rawtext":[{"text":"§a[BTV]§r Hold §eBTV RTX Switcher§r (1 Torch + 1 Dirt + 1 Glass) or run §b!btv§r for sliders: Shader Intensity, Upscale Target, Fog Intensity, and Particle Density."}]}
`,
    },
  ];
}
