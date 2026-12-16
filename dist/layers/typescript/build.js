import importPlugin from 'eslint-plugin-import';
import tseslint from 'typescript-eslint';
import { tsFiles } from '../../internal/constants.js';
import { buildParserLanguageOptions, normalizeProjectService, } from '../../internal/project-service.js';
const typeCheckedPresetName = {
    recommended: 'recommendedTypeChecked',
    strict: 'strictTypeChecked',
};
export function buildDefaultTypeScriptLayer() {
    return [...tseslint.configs.recommended];
}
export function buildTypeScriptPresetLayer(rootDir, preset, options = {}) {
    const projectService = options.projectService !== undefined
        ? normalizeProjectService(options.projectService)
        : undefined;
    if (projectService?.typeChecked) {
        return [buildTypeCheckedScopeConfig(rootDir, preset, options)];
    }
    const needsScopeOverlay = rootDir !== undefined ||
        projectService !== undefined ||
        options.rules !== undefined ||
        options.ignores !== undefined ||
        options.files !== undefined;
    return needsScopeOverlay
        ? [...tseslint.configs[preset], buildScopeConfig(rootDir, options)]
        : [...tseslint.configs[preset]];
}
function buildScopeConfig(rootDir, options) {
    const files = options.files ?? tsFiles;
    const projectService = options.projectService !== undefined
        ? normalizeProjectService(options.projectService)
        : undefined;
    const config = {
        files,
        plugins: { import: importPlugin },
    };
    if (rootDir !== undefined || projectService !== undefined) {
        config.languageOptions = buildParserLanguageOptions(rootDir, projectService);
    }
    if (options.ignores !== undefined) {
        config.ignores = options.ignores;
    }
    if (options.rules !== undefined) {
        config.rules = options.rules;
    }
    return config;
}
function buildTypeCheckedScopeConfig(rootDir, preset, options) {
    return {
        extends: tseslint.configs[typeCheckedPresetName[preset]],
        ...buildScopeConfig(rootDir, options),
    };
}
