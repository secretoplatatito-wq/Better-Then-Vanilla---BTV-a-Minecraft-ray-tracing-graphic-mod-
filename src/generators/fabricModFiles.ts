import { BtvSettingsState, PresetId } from '../lib/btvConfig';

export interface GeneratedFile {
  path: string;
  content: string;
}

export function generateFabricModFiles(
  minecraftVersion: string,
  preset: PresetId,
  settings: BtvSettingsState,
): GeneratedFile[] {
  const cleanMcVersion = minecraftVersion.trim() || '26.3';

  return [
    {
      path: 'gradle.properties',
      content: `# Better Than Vanilla - Single-variable Minecraft version config
# Note: Minecraft "1.26.66" is a Bedrock Edition mobile release.
# For Java Edition via ZalithLauncher / Fabric, set the closest Java release here (e.g. 26.3 or 1.21.4).
org.gradle.jvmargs=-Xmx2G
minecraft_version=${cleanMcVersion}
yarn_mappings=${cleanMcVersion}+build.1
loader_version=0.16.10
fabric_version=0.119.0+${cleanMcVersion}
sodium_version=0.9.0
iris_version=1.11.0
mod_version=1.0.0
maven_group=com.btv
archives_base_name=better-than-vanilla
`,
    },
    {
      path: 'settings.gradle',
      content: `pluginManagement {
    repositories {
        maven {
            name = 'Fabric'
            url = 'https://maven.fabricmc.net/'
        }
        mavenCentral()
        gradlePluginPortal()
    }
}
rootProject.name = 'better-than-vanilla'
`,
    },
    {
      path: 'build.gradle',
      content: `plugins {
    id 'fabric-loom' version '1.9-SNAPSHOT'
    id 'maven-publish'
}

version = project.mod_version
group = project.maven_group

base {
    archivesName = project.archives_base_name
}

repositories {
    mavenCentral()
    maven {
        name = "Modrinth"
        url = "https://api.modrinth.com/maven"
        content {
            includeGroup "maven.modrinth"
        }
    }
}

dependencies {
    minecraft "com.mojang:minecraft:\${project.minecraft_version}"
    mappings "net.fabricmc:yarn:\${project.yarn_mappings}:v2"
    modImplementation "net.fabricmc:fabric-loader:\${project.loader_version}"
    modImplementation "net.fabricmc.fabric-api:fabric-api:\${project.fabric_version}"

    // Compile against Iris API & Sodium (optional runtime verification via Fabric Loader)
    modCompileOnly "maven.modrinth:sodium:\${project.sodium_version}"
    modCompileOnly "maven.modrinth:iris:\${project.iris_version}"
}

processResources {
    inputs.property "version", project.version
    filesMatching("fabric.mod.json") {
        expand "version": project.version, "minecraft_version": project.minecraft_version
    }
}

tasks.withType(JavaCompile).configureEach {
    it.options.release = 21
}

java {
    withSourcesJar()
    sourceCompatibility = JavaVersion.VERSION_21
    targetCompatibility = JavaVersion.VERSION_21
}
`,
    },
    {
      path: '.github/workflows/build.yml',
      content: `name: Build Better Than Vanilla (.jar)

on:
  push:
    branches: [ "main" ]
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Java 21
        uses: actions/setup-java@v4
        with:
          java-version: '21'
          distribution: 'temurin'

      - name: Setup Gradle
        uses: gradle/actions/setup-gradle@v4

      - name: Compile Fabric Mod JAR
        run: ./gradlew build

      - name: Upload Better Than Vanilla JAR Artifact
        uses: actions/upload-artifact@v4
        with:
          name: better-than-vanilla-mod
          path: build/libs/*.jar
`,
    },
    {
      path: 'src/main/resources/fabric.mod.json',
      content: `{
  "schemaVersion": 1,
  "id": "better_than_vanilla",
  "version": "\${version}",
  "name": "Better Than Vanilla",
  "description": "Mobile-first atmospheric shader manager, BTV Optimizer, and ZalithLauncher renderer auto-tuner. Keeps your texture pack untouched.",
  "authors": ["Better Than Vanilla Contributors"],
  "license": "MIT",
  "environment": "client",
  "entrypoints": {
    "client": [
      "com.btv.BetterThanVanillaMod"
    ]
  },
  "depends": {
    "fabricloader": ">=0.16.0",
    "fabric-api": "*",
    "minecraft": ">=\${minecraft_version}",
    "java": ">=21"
  },
  "recommends": {
    "sodium": "*",
    "iris": "*"
  }
}
`,
    },
    {
      path: 'src/main/resources/assets/better_than_vanilla/lang/en_us.json',
      content: `{
  "btv.title": "Better Than Vanilla",
  "btv.subtitle": "Atmospheric Shaders & Mobile Optimizer",
  "btv.key.open_menu": "Open BTV Settings",
  "btv.category": "Better Than Vanilla",
  "btv.preset.potato": "Potato",
  "btv.preset.low": "Low",
  "btv.preset.medium": "Medium",
  "btv.preset.high": "High",
  "btv.preset.ultra": "Ultra",
  "btv.preset.max": "Max",
  "btv.shaders.on": "Shaders: ON",
  "btv.shaders.off": "Shaders: OFF",
  "btv.benchmark.run": "Run Camera Benchmark",
  "btv.pc.only": "PC Windows Bonus (ReShade & DLSS 5)"
}
`,
    },
    {
      path: 'src/main/java/com/btv/BetterThanVanillaMod.java',
      content: `package com.btv;

import com.btv.compat.BtvRendererDetector;
import com.btv.compat.IrisApiBridge;
import com.btv.config.BtvConfig;
import com.btv.optimizer.BtvOptimizer;
import com.btv.ui.BtvSettingsScreen;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;
import net.fabricmc.fabric.api.client.keybinding.v1.KeyBindingHelper;
import net.minecraft.client.option.KeyBinding;
import net.minecraft.client.util.InputUtil;
import org.lwjgl.glfw.GLFW;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class BetterThanVanillaMod implements ClientModInitializer {
    public static final String MOD_ID = "better_than_vanilla";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    private static BtvConfig config;
    private static BtvOptimizer optimizer;
    private static BtvRendererDetector.RendererReport rendererReport;
    private static KeyBinding openSettingsKey;

    @Override
    public void onInitializeClient() {
        config = BtvConfig.loadOrCreate();
        optimizer = new BtvOptimizer(config);

        openSettingsKey = KeyBindingHelper.registerKeyBinding(new KeyBinding(
                "btv.key.open_menu",
                InputUtil.Type.KEYSYM,
                GLFW.GLFW_KEY_B,
                "btv.category"
        ));

        ClientTickEvents.END_CLIENT_TICK.register(client -> {
            if (rendererReport == null && client.getWindow() != null) {
                rendererReport = BtvRendererDetector.detectAndTune(config);
                IrisApiBridge.syncAndReloadIfChanged(config);
            }

            while (openSettingsKey.wasPressed()) {
                client.setScreen(new BtvSettingsScreen(client.currentScreen, config, optimizer, rendererReport));
            }

            if (client.world != null) {
                optimizer.onClientTick(client);
            }
        });

        LOGGER.info("Better Than Vanilla initialized (default preset: {})", config.preset);
    }

    public static BtvConfig getConfig() {
        return config;
    }

    public static BtvOptimizer getOptimizer() {
        return optimizer;
    }
}
`,
    },
    {
      path: 'src/main/java/com/btv/config/BtvConfig.java',
      content: `package com.btv.config;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import net.fabricmc.loader.api.FabricLoader;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

public class BtvConfig {
    private static final Gson GSON = new GsonBuilder().setPrettyPrinting().create();
    private static final Path CONFIG_PATH = FabricLoader.getInstance()
            .getConfigDir()
            .resolve("better_than_vanilla.json");

    public String preset = "${preset}";
    public boolean shadersEnabled = ${Boolean(settings.shadersEnabled)};
    public int renderScale = ${Math.round(Number(settings.renderScale ?? 75))};
    public boolean autoOptimizer = ${Boolean(settings.autoOptimizer)};
    public int targetFps = ${Number(settings.targetFps ?? 60)};
    public boolean thermalGuard = ${Boolean(settings.thermalGuard)};

    // Fog
    public boolean volumetricFog = ${Boolean(settings.volumetricFog)};
    public double fogDensity = ${Number(settings.fogDensity ?? 1.0)};
    public double fogHeightFalloff = ${Number(settings.fogHeightFalloff ?? 1.0)};
    public int volumetricFogSteps = ${Number(settings.volumetricFogQuality ?? 8)};
    public boolean morningMist = ${Boolean(settings.morningMist)};
    public boolean weatherFog = ${Boolean(settings.weatherFog)};
    public boolean aerialPerspective = ${Boolean(settings.aerialPerspective)};
    public boolean biomeFogTint = ${Boolean(settings.biomeFogTint)};

    // Clouds
    public boolean volumetricClouds = ${Boolean(settings.volumetricClouds)};
    public double cloudCoverage = ${Number(settings.cloudCoverage ?? 0.45)};
    public int cloudAltitude = ${Number(settings.cloudAltitude ?? 320)};
    public double cloudDensity = ${Number(settings.cloudDensity ?? 1.0)};
    public int cloudThickness = ${Number(settings.cloudThickness ?? 110)};
    public double cloudWindSpeed = ${Number(settings.cloudWindSpeed ?? 1.0)};
    public int cloudQuality = ${Number(settings.cloudQuality ?? 2)};
    public boolean cloudShadows = ${Boolean(settings.cloudShadows)};

    // Light
    public int shadowMapResolution = ${Number(settings.shadowQuality ?? 1024)};
    public int shadowDistance = ${Number(settings.shadowDistance ?? 96)};
    public double shadowSoftness = ${Number(settings.shadowSoftness ?? 1.0)};
    public boolean giEnabled = ${Boolean(settings.giEnabled)};
    public double giStrength = ${Number(settings.giStrength ?? 1.0)};
    public boolean ssaoEnabled = ${Boolean(settings.ambientOcclusion)};
    public boolean contactShadows = ${Boolean(settings.contactShadows)};
    public boolean godRays = ${Boolean(settings.godRays)};

    // Water & Camera
    public int ssrQuality = ${Number(settings.ssrQuality ?? 1)};
    public boolean waterWaves = ${Boolean(settings.waterWaves)};
    public boolean rainWetness = ${Boolean(settings.rainWetness)};
    public boolean parallaxOcclusion = ${Boolean(settings.parallaxOcclusion)};
    public boolean taaEnabled = ${Boolean(settings.taaEnabled)};
    public double casSharpening = ${Number(settings.casSharpening ?? 0.45)};
    public boolean bloom = ${Boolean(settings.bloom)};
    public boolean autoExposure = ${Boolean(settings.autoExposure)};

    public static BtvConfig loadOrCreate() {
        if (Files.exists(CONFIG_PATH)) {
            try {
                String json = Files.readString(CONFIG_PATH);
                BtvConfig loaded = GSON.fromJson(json, BtvConfig.class);
                if (loaded != null) return loaded;
            } catch (IOException ignored) {}
        }
        BtvConfig fresh = new BtvConfig();
        fresh.save();
        return fresh;
    }

    public void save() {
        try {
            Files.createDirectories(CONFIG_PATH.getParent());
            Files.writeString(CONFIG_PATH, GSON.toJson(this));
        } catch (IOException ignored) {}
    }

    public void applyPreset(String presetName) {
        this.preset = presetName;
        switch (presetName) {
            case "potato" -> {
                renderScale = 55; volumetricFog = false; volumetricClouds = false;
                cloudQuality = 1; shadowMapResolution = 512; shadowDistance = 48;
                giEnabled = false; ssrQuality = 0; taaEnabled = false;
            }
            case "low" -> {
                renderScale = 65; volumetricFog = true; volumetricFogSteps = 4;
                volumetricClouds = false; cloudQuality = 1; shadowMapResolution = 1024;
                shadowDistance = 64; giEnabled = false; ssrQuality = 1; taaEnabled = true;
            }
            case "high" -> {
                renderScale = 85; volumetricFog = true; volumetricFogSteps = 12;
                volumetricClouds = true; cloudQuality = 3; shadowMapResolution = 2048;
                shadowDistance = 128; giEnabled = true; ssrQuality = 2; taaEnabled = true;
            }
            case "ultra" -> {
                renderScale = 100; volumetricFog = true; volumetricFogSteps = 12;
                volumetricClouds = true; cloudQuality = 3; shadowMapResolution = 2048;
                shadowDistance = 160; giEnabled = true; ssrQuality = 3; taaEnabled = true;
            }
            case "max" -> {
                renderScale = 125; volumetricFog = true; volumetricFogSteps = 20;
                volumetricClouds = true; cloudQuality = 4; shadowMapResolution = 4096;
                shadowDistance = 224; giEnabled = true; ssrQuality = 3; taaEnabled = true;
            }
            default -> {
                renderScale = 75; volumetricFog = true; volumetricFogSteps = 8;
                volumetricClouds = true; cloudQuality = 2; shadowMapResolution = 1024;
                shadowDistance = 96; giEnabled = true; ssrQuality = 1; taaEnabled = true;
            }
        }
        save();
    }
}
`,
    },
    {
      path: 'src/main/java/com/btv/compat/BtvRendererDetector.java',
      content: `package com.btv.compat;

import com.btv.config.BtvConfig;
import org.lwjgl.opengl.GL11;

import java.util.Locale;

public class BtvRendererDetector {
    public record RendererReport(
            String rendererName,
            String glVersion,
            String detectedDriver,
            boolean isWindowsPc,
            String warningMessage
    ) {}

    public static RendererReport detectAndTune(BtvConfig config) {
        String renderer = safeGlString(GL11.GL_RENDERER);
        String version = safeGlString(GL11.GL_VERSION);
        String os = System.getProperty("os.name", "").toLowerCase(Locale.ROOT);
        boolean isWindows = os.contains("win");
        String lower = renderer.toLowerCase(Locale.ROOT);

        String driver = "Desktop OpenGL";
        String warning = "";

        if (lower.contains("gl4es")) {
            driver = "GL4ES Legacy Wrapper";
            warning = "GL4ES detected: volumetric clouds & GI auto-disabled to prevent compile errors.";
            config.applyPreset("potato");
        } else if (lower.contains("mobileglues")) {
            driver = "Zalith MobileGlues";
        } else if (lower.contains("ltw")) {
            driver = "Zalith LTW Translator";
            if ("ultra".equals(config.preset) || "max".equals(config.preset)) {
                config.applyPreset("medium");
                warning = "LTW renderer detected: capped preset to Medium for mobile stability.";
            }
        }

        return new RendererReport(renderer, version, driver, isWindows, warning);
    }

    private static String safeGlString(int key) {
        try {
            String value = GL11.glGetString(key);
            return value != null ? value : "Unknown";
        } catch (Throwable t) {
            return "Unavailable";
        }
    }
}
`,
    },
    {
      path: 'src/main/java/com/btv/compat/IrisApiBridge.java',
      content: `package com.btv.compat;

import com.btv.config.BtvConfig;
import net.fabricmc.loader.api.FabricLoader;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

public class IrisApiBridge {
    private static final String PACK_NAME = "BTV_Atmosphere_Mobile.zip";

    public static void syncAndReloadIfChanged(BtvConfig config) {
        Path shaderDir = FabricLoader.getInstance().getGameDir().resolve("shaderpacks");
        Path propsPath = shaderDir.resolve(PACK_NAME + ".txt");

        StringBuilder sb = new StringBuilder();
        sb.append("VOLUMETRIC_FOG=").append(config.volumetricFog).append("\\n");
        sb.append("FOG_DENSITY=").append(config.fogDensity).append("\\n");
        sb.append("FOG_HEIGHT_FALLOFF=").append(config.fogHeightFalloff).append("\\n");
        sb.append("VL_FOG_STEPS=").append(config.volumetricFogSteps).append("\\n");
        sb.append("VOLUMETRIC_CLOUDS=").append(config.volumetricClouds).append("\\n");
        sb.append("CLOUD_QUALITY=").append(config.cloudQuality).append("\\n");
        sb.append("shadowMapResolution=").append(config.shadowMapResolution).append("\\n");
        sb.append("shadowDistance=").append(config.shadowDistance).append("\\n");
        sb.append("GI_ENABLED=").append(config.giEnabled).append("\\n");
        sb.append("SSR_QUALITY=").append(config.ssrQuality).append("\\n");
        sb.append("TAA_ENABLED=").append(config.taaEnabled).append("\\n");
        sb.append("CAS_SHARPENING=").append(config.casSharpening).append("\\n");
        sb.append("BTV_RENDER_SCALE=").append(config.renderScale).append("\\n");

        try {
            Files.createDirectories(shaderDir);
            Files.writeString(propsPath, sb.toString());
        } catch (IOException ignored) {}

        // Trigger Iris reload via reflection when Iris is loaded
        if (FabricLoader.getInstance().isModLoaded("iris")) {
            try {
                Class<?> apiClass = Class.forName("net.irisshaders.iris.api.v0.IrisApi");
                Object instance = apiClass.getMethod("getInstance").invoke(null);
                Object irisConfig = apiClass.getMethod("getConfig").invoke(instance);
                irisConfig.getClass().getMethod("setShadersEnabledAndApply", boolean.class)
                        .invoke(irisConfig, config.shadersEnabled);
            } catch (Throwable ignored) {}
        }
    }
}
`,
    },
    {
      path: 'src/main/java/com/btv/optimizer/BtvOptimizer.java',
      content: `package com.btv.optimizer;

import com.btv.compat.IrisApiBridge;
import com.btv.config.BtvConfig;
import net.minecraft.client.MinecraftClient;

import java.util.Arrays;

public class BtvOptimizer {
    private final BtvConfig config;
    private final double[] frameSamplesMs = new double[120];
    private int sampleIndex = 0;
    private long lastFrameNs = System.nanoTime();
    private double baselineFrameMs = 0;
    private int ticksSinceTune = 0;
    private boolean thermalThrottling = false;

    public BtvOptimizer(BtvConfig config) {
        this.config = config;
        Arrays.fill(frameSamplesMs, 16.6);
    }

    public void onClientTick(MinecraftClient client) {
        long now = System.nanoTime();
        double frameMs = Math.min(250.0, (now - lastFrameNs) / 1_000_000.0);
        lastFrameNs = now;

        frameSamplesMs[sampleIndex] = frameMs;
        sampleIndex = (sampleIndex + 1) % frameSamplesMs.length;

        double avgMs = getAverageFrameTimeMs();
        if (baselineFrameMs <= 0) baselineFrameMs = avgMs;

        // Thermal guard: sustained >28% frame-time growth vs initial baseline
        thermalThrottling = config.thermalGuard && avgMs > baselineFrameMs * 1.28;

        ticksSinceTune++;
        if (config.autoOptimizer && ticksSinceTune >= 100) {
            ticksSinceTune = 0;
            double currentFps = 1000.0 / Math.max(1.0, avgMs);
            if (currentFps < config.targetFps * 0.92 || thermalThrottling) {
                if (stepDown()) {
                    config.save();
                    IrisApiBridge.syncAndReloadIfChanged(config);
                }
            }
        }
    }

    private boolean stepDown() {
        if (config.renderScale > 55) { config.renderScale -= 5; return true; }
        if (config.volumetricFog && config.volumetricFogSteps > 4) { config.volumetricFogSteps = 4; return true; }
        if (config.volumetricClouds && config.cloudQuality > 1) { config.cloudQuality -= 1; return true; }
        if (config.shadowMapResolution > 512) { config.shadowMapResolution = 512; return true; }
        if (config.giEnabled) { config.giEnabled = false; return true; }
        if (config.ssrQuality > 0) { config.ssrQuality -= 1; return true; }
        return false;
    }

    public double getAverageFrameTimeMs() {
        double sum = 0;
        for (double v : frameSamplesMs) sum += v;
        return sum / frameSamplesMs.length;
    }

    public double getOnePercentLowFps() {
        double[] copy = Arrays.copyOf(frameSamplesMs, frameSamplesMs.length);
        Arrays.sort(copy);
        double p99Ms = copy[copy.length - 2];
        return 1000.0 / Math.max(1.0, p99Ms);
    }

    public boolean isThermalThrottling() {
        return thermalThrottling;
    }
}
`,
    },
    {
      path: 'src/main/java/com/btv/ui/BtvSettingsScreen.java',
      content: `package com.btv.ui;

import com.btv.compat.BtvRendererDetector;
import com.btv.compat.IrisApiBridge;
import com.btv.config.BtvConfig;
import com.btv.optimizer.BtvOptimizer;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.widget.ButtonWidget;
import net.minecraft.text.Text;

public class BtvSettingsScreen extends Screen {
    private final Screen parent;
    private final BtvConfig config;
    private final BtvOptimizer optimizer;
    private final BtvRendererDetector.RendererReport report;

    public BtvSettingsScreen(
            Screen parent,
            BtvConfig config,
            BtvOptimizer optimizer,
            BtvRendererDetector.RendererReport report
    ) {
        super(Text.translatable("btv.title"));
        this.parent = parent;
        this.config = config;
        this.optimizer = optimizer;
        this.report = report;
    }

    @Override
    protected void init() {
        int centerX = this.width / 2;
        int btnW = 140;
        int btnH = 28; // Large touch-friendly target for ZalithLauncher

        String[] presets = {"potato", "low", "medium", "high", "ultra", "max"};
        for (int i = 0; i < presets.length; i++) {
            final String p = presets[i];
            int col = i % 3;
            int row = i / 3;
            int x = centerX - 220 + col * 148;
            int y = 64 + row * 34;
            this.addDrawableChild(ButtonWidget.builder(Text.literal("Preset: " + p.toUpperCase()), b -> {
                config.applyPreset(p);
                IrisApiBridge.syncAndReloadIfChanged(config);
            }).dimensions(x, y, btnW, btnH).build());
        }

        this.addDrawableChild(ButtonWidget.builder(
                Text.literal(config.shadersEnabled ? "Shaders: ON" : "Shaders: OFF"),
                b -> {
                    config.shadersEnabled = !config.shadersEnabled;
                    config.save();
                    IrisApiBridge.syncAndReloadIfChanged(config);
                    b.setMessage(Text.literal(config.shadersEnabled ? "Shaders: ON" : "Shaders: OFF"));
                }
        ).dimensions(centerX - 150, 142, 144, 30).build());

        this.addDrawableChild(ButtonWidget.builder(
                Text.literal("Scale: " + config.renderScale + "%"),
                b -> {
                    config.renderScale = config.renderScale >= 100 ? 55 : config.renderScale + 10;
                    config.save();
                    IrisApiBridge.syncAndReloadIfChanged(config);
                    b.setMessage(Text.literal("Scale: " + config.renderScale + "%"));
                }
        ).dimensions(centerX + 6, 142, 144, 30).build());

        this.addDrawableChild(ButtonWidget.builder(Text.literal("Done"), b -> this.close())
                .dimensions(centerX - 75, this.height - 38, 150, 28)
                .build());
    }

    @Override
    public void render(DrawContext context, int mouseX, int mouseY, float delta) {
        this.renderBackground(context, mouseX, mouseY, delta);
        super.render(context, mouseX, mouseY, delta);

        int centerX = this.width / 2;
        context.drawCenteredTextWithShadow(this.textRenderer, this.title, centerX, 18, 0xFFFFFF);
        String telemetry = String.format(
                "Avg %.1f ms | 1%% Low %.0f FPS | Thermal: %s",
                optimizer.getAverageFrameTimeMs(),
                optimizer.getOnePercentLowFps(),
                optimizer.isThermalThrottling() ? "THROTTLING" : "Nominal"
        );
        context.drawCenteredTextWithShadow(this.textRenderer, telemetry, centerX, 36, 0x94A3B8);

        if (report != null) {
            context.drawCenteredTextWithShadow(
                    this.textRenderer,
                    "Renderer: " + report.detectedDriver() + " (" + report.glVersion() + ")",
                    centerX,
                    188,
                    0x10B981
            );
            if (!report.warningMessage().isEmpty()) {
                context.drawCenteredTextWithShadow(this.textRenderer, report.warningMessage(), centerX, 204, 0xF59E0B);
            }
        }
    }

    @Override
    public void close() {
        if (this.client != null) {
            this.client.setScreen(parent);
        }
    }
}
`,
    },
    {
      path: 'ZALITH_SETUP_GUIDE.md',
      content: `# ZalithLauncher2 Setup Guide (Android)

1. Install **ZalithLauncher2** matching your Android CPU architecture (arm64-v8a).
2. Open **Renderer Settings** in ZalithLauncher and select **MobileGlues** (best for Snapdragon Adreno) or **LTW** (for Dimensity/Mali). Avoid GL4ES for volumetric shaders.
3. Allocate **3072 MB – 4096 MB RAM** (leave headroom for Android OS so it does not kill the JVM).
4. Create a **Fabric ${cleanMcVersion}** profile and place these JARs into \`.minecraft/mods\`:
   - \`fabric-api\`
   - \`sodium\` (required by Iris)
   - \`iris\` (loads \`BTV_Atmosphere_Mobile.zip\`)
   - \`better-than-vanilla-1.0.0.jar\` (compiled via GitHub Actions from this repo)
   - Recommended helper mods (verify exact version on Modrinth): \`lithium\`, \`ferritecore\`, \`immediatelyfast\`.
5. Put \`BTV_Atmosphere_Mobile.zip\` into \`.minecraft/shaderpacks/\`.
6. Recommended JVM flags:
   \`-XX:+UseG1GC -XX:MaxGCPauseMillis=25 -XX:+UnlockExperimentalVMOptions -XX:G1NewSizePercent=20\`
`,
    },
    {
      path: 'PHONE_TEST_CHECKLIST.md',
      content: `# Real Phone Verification Checklist

- [ ] Launch Minecraft Java via ZalithLauncher2 with MobileGlues or LTW.
- [ ] Confirm no OpenGL shader compile errors appear in chat on world join.
- [ ] Press B (or bind touch button) to open Better Than Vanilla settings.
- [ ] Verify your original block textures are untouched (no texture pack override).
- [ ] Check sunrise/morning valley mist, volumetric cloud drift, water SSR reflections, and sun shafts.
- [ ] Run for 10 minutes and check if Phone Thermal Guard steps down smoothly instead of stuttering.
- [ ] If a crash happens, share \`logs/latest.log\` and \`hs_err_pid*.log\` from \`.minecraft/\`.
`,
    },
  ];
}
