# @skepsik/eslint-config

Общая flat-конфигурация ESLint для TypeScript-проектов.

## Установка

peerDependencies (ставятся в проекте-потребителе):

```bash
npm i -D eslint typescript-eslint @skepsik/eslint-config
```

Входит в пакет (`dependencies`, отдельно ставить не нужно):

- `@eslint/js`
- `eslint-config-prettier`
- `eslint-plugin-import`
- `eslint-plugin-perfectionist`

Node.js ≥ 22.

## Использование

### `createConfig` (типичный случай)

```ts
// eslint.config.ts
import { createConfig } from '@skepsik/eslint-config';

export default createConfig();
```

Только синтаксис, с `projectService`: парсер знает типы, но без type-checked правил:

```ts
export default createConfig({
  rootDir: import.meta.dirname,
  typescript: true,
});
```

Type-checked правила и `projectService`:

```ts
export default createConfig({
  rootDir: import.meta.dirname,
  typescript: {
    projectService: {
      typeChecked: true,
      allowDefaultProject: ['eslint.config.ts', 'prettier.config.ts'],
    },
  },
});
```

Строгий синтаксический пресет:

```ts
export default createConfig({
  typescript: { preset: 'strict' },
});
```

### Сборка из слоёв

```ts
import { defineConfig } from 'eslint/config';
import {
  base,
  createTypeScriptContext,
  prettier,
  stylistic,
  stylisticTypeAware,
} from '@skepsik/eslint-config';

const ts = createTypeScriptContext({ rootDir: import.meta.dirname });

export default defineConfig([
  ...base({ ignores: ['drizzle/**'] }),
  ...ts.recommended({ rules: stylistic() }),
  ...ts.recommended({
    files: ['apps/runtime/src/**', 'packages/core/src/**'],
    projectService: true,
    rules: stylisticTypeAware(),
  }),
  ...prettier(),
]);
```

`stylistic()` / `stylisticTypeAware()` возвращают **`RulesConfig`** — встраивай в `{ rules: … }` или в `ts.recommended({ rules })`. Type-aware rules — только в block с `projectService` / `typeChecked`.

Слои также доступны из `@skepsik/eslint-config/layers`.

### Monorepo с вложенными `eslint.config.ts`

Передавай **`rootDir`** в **каждом** конфиге:

```ts
// eslint.config.ts (корень репо)
export default createConfig({
  rootDir: import.meta.dirname,
  typescript: {
    projectService: {
      typeChecked: true,
      allowDefaultProject: ['eslint.config.ts'],
    },
  },
});
```

```ts
// apps/web/eslint.config.ts
export default createConfig({
  rootDir: import.meta.dirname,
});
```

Без `rootDir` во вложенных конфигах ESLint может упасть с:

```text
No tsconfigRootDir was set, and multiple candidate TSConfigRootDirs are present
```

Подробнее — [Зачем `rootDir`](#зачем-rootdir).

### Переопределения

```ts
export default createConfig(
  {
    typescript: {
      projectService: { typeChecked: true },
    },
  },
  {
    files: ['**/*.test.ts'],
    rules: { '@typescript-eslint/no-explicit-any': 'off' },
  },
);
```

## API

### `createConfig(options?, ...overrides)`

Возвращает массив flat-конфигурации (через ESLint `defineConfig`).

#### `options`

| Поле         | Тип                             | Описание                                                                                                              |
| ------------ | ------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `rootDir`    | `string?`                       | Директория этого `eslint.config.ts` — обычно `import.meta.dirname`. **Обязателен в monorepo с вложенными конфигами.** |
| `ignores`    | `string[]?`                     | Дополнительные маски игнора (всегда включает `**/dist/**`). `node_modules` ESLint игнорирует сам.                     |
| `typescript` | `boolean \| TypeScriptOptions?` | См. ниже.                                                                                                             |
| `vue`        | `boolean \| VueOptions?`        | Пока не реализовано.                                                                                                  |
| `react`      | `boolean \| ReactOptions?`      | Пока не реализовано.                                                                                                  |

#### `TypeScriptOptions`

| Поле             | Тип                          | Описание                                             |
| ---------------- | ---------------------------- | ---------------------------------------------------- |
| `preset`         | `'recommended' \| 'strict'?` | Пресет tseslint. По умолчанию: `recommended`.        |
| `projectService` | `ProjectServiceOptions?`     | `projectService` парсера TypeScript.                 |
| `files`          | `string[]?`                  | Ограничить scope этими масками.                      |
| `ignores`        | `string[]?`                  | Исключения **внутри scope** — см. [Игноры](#игноры). |
| `rules`          | `RulesConfig?`               | Merge в scoped typescript-блок.                      |

`typescript: true` ≡ `{ preset: 'recommended', projectService: true }`.

`createConfig` собирается через `ts.recommended()` / `ts.strict()`: в scope всегда `stylistic()`, при `projectService` — ещё и `stylisticTypeAware()`.

#### `ProjectServiceOptions`

| Форма                                                         | Пресет                   | `projectService`      |
| ------------------------------------------------------------- | ------------------------ | --------------------- |
| _(нет `typescript`)_                                          | `recommended`            | выкл                  |
| `true` (краткая запись на `typescript`)                       | `recommended`            | вкл, только синтаксис |
| `{ preset: 'strict' }`                                        | `strict`                 | выкл                  |
| `{ projectService: true }`                                    | `recommended`            | вкл                   |
| `{ projectService: { typeChecked: true } }`                   | `recommendedTypeChecked` | вкл                   |
| `{ preset: 'strict', projectService: { typeChecked: true } }` | `strictTypeChecked`      | вкл                   |

Объектная форма:

| Поле                  | Тип         | Описание                                                             |
| --------------------- | ----------- | -------------------------------------------------------------------- |
| `typeChecked`         | `boolean?`  | Пресет `*TypeChecked`. Требует `projectService`.                     |
| `allowDefaultProject` | `string[]?` | Маски TS-файлов вне tsconfig (используется дефолтный проект пакета). |

### Слои и rules kits

| Функция                                | Возвращает    | Роль                                                                           |
| -------------------------------------- | ------------- | ------------------------------------------------------------------------------ |
| `base({ ignores? })`                   | `Config[]`    | игноры, `@eslint/js`, perfectionist                                            |
| `createTypeScriptContext({ rootDir })` | контекст      | `rootDir` для `recommended()` / `strict()`                                     |
| `ts.recommended(scope?)`               | `Config[]`    | preset tseslint + parser scope + merge `rules`                                 |
| `ts.strict(scope?)`                    | `Config[]`    | то же с пресетом `strict`                                                      |
| `stylistic()`                          | `RulesConfig` | `consistent-type-imports`, `consistent-type-specifier-style`, `no-unused-vars` |
| `stylisticTypeAware()`                 | `RulesConfig` | `consistent-type-exports` (нужен type info)                                    |
| `prettier()`                           | `Config[]`    | `eslint-config-prettier` (ставить последним)                                   |

`TypeScriptScopeOptions`: `{ files?, ignores?, projectService?, rules? }`.

### Stylistic rules

| Kit                    | Правила                 | Type info | Куда класть                                                             |
| ---------------------- | ----------------------- | --------- | ----------------------------------------------------------------------- |
| `stylistic()`          | imports, no-unused-vars | нет       | `ts.recommended({ rules: stylistic() })`                                |
| `stylisticTypeAware()` | consistent-type-exports | **да**    | `ts.recommended({ projectService, rules })` — preset spread даёт plugin |

Composable — руками, тем же `ts.recommended({ rules })`. `createConfig` — тот же путь, stylistic-киты подмешиваются в scope автоматически.

## Игноры

Два уровня:

| Уровень        | Где                                                      | Назначение                                                    |
| -------------- | -------------------------------------------------------- | ------------------------------------------------------------- |
| **глобальный** | `base({ ignores })`, `createConfig({ ignores })`         | не линтить каталоги целиком (`drizzle/**`, `**/generated/**`) |
| **scope**      | `ts.recommended({ ignores })`, `typescript: { ignores }` | точечно вырезать файлы **из этого typescript-блока**          |

### Scope `ignores` — для точечных исключений

Когда один scope почти подходит, но пара путей — нет:

```ts
...ts.recommended({
  files: ['packages/core/src/**'],
  ignores: ['packages/core/src/generated/**'],
  projectService: { typeChecked: true },
}),
```

Действует на **конкретный блок** (typeChecked preset или parser overlay), не на весь конфиг. Синтаксический preset из `tseslint.configs.recommended`, разложенный глобально, scope `ignores` **не отключает** — для полного отключения используй глобальный `ignores` или отдельный `eslint.config`.

Scope `ignores` имеет смысл при `rootDir`, `projectService`, `typeChecked` или явных `files` — когда typescript-слой реально эмитит scoped-блок.

### Не для пересечения множеств

**Плохая идея:** один конфиг с `files: ['src/**']` + `ignores`, имитирующими «`src` минус `legacy`» или пересечение нескольких деревьев.

**Лучше:**

- разные `eslint.config.*` по пакетам / приложениям;
- composable: несколько `ts.recommended({ files })` с разными scope;
- глобальный `ignores`, если каталог не должен линтиться вообще.

`files` + `ignores` — исключение **из уже заданного scope**, не замена нормальной декомпозиции конфигов.

## Что входит в конфиг

1. игнор `**/dist/**` (+ кастомные `ignores`)
2. `@eslint/js` recommended
3. `eslint-plugin-perfectionist` — `recommended-natural`
4. пресет `typescript-eslint` из `typescript.preset` и `typescript.projectService`
5. TypeScript-блок с правилами `stylistic()` и, при наличии `projectService`, `stylisticTypeAware()`
6. твои переопределения
7. `eslint-config-prettier`

## Зачем `rootDir`

В публичном API опция называется **`rootDir`**. Внутри передаётся в парсер как `parserOptions.tsconfigRootDir`.

Пресеты вроде `tseslint.configs.recommended` — **геттеры с побочным эффектом**: при чтении регистрируют кандидатов для автоопределения `tsconfigRootDir`. Если в одном запуске ESLint несколько конфигов, явный `rootDir` обходит это автоопределение.

`rootDir` обязателен во вложенных monorepo-конфигах; для одного корневого конфига — опционален.

## TypeScript: `verbatimModuleSyntax`

В этом репозитории включён в `tsconfig.json`; для потребителей — **рекомендуется** в `compilerOptions`:

```json
{
  "compilerOptions": {
    "verbatimModuleSyntax": true
  }
}
```

Проверка: `npm run typecheck` (`tsc --noEmit`).

**Что ловит `tsc` (TS1484):** type-only import без пометки:

```ts
import { Config, defineConfig } from 'eslint/config'; // Config только как тип → error
```

**Пример исправления**

```ts
import type { Config } from 'eslint/config';
import { defineConfig } from 'eslint/config';
```

## dependencies и peerDependencies

| Пакет                                                                                         | Роль                                                   |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `eslint`, `typescript-eslint`                                                                 | **peerDependencies** — одна общая копия в потребителе. |
| `@eslint/js`, `eslint-config-prettier`, `eslint-plugin-import`, `eslint-plugin-perfectionist` | **dependencies** — идут с пакетом.                     |

## Не реализовано

- `vue` — Vue / `eslint-plugin-vue`
- `react` — React / `eslint-plugin-react`
