# 发布 SOP

本文档描述将 `@link1987/llm-byok` 和 `@link1987/llm-byok-react` 发布到 npm 的标准流程。

## 前置条件

- Node.js >= 18
- pnpm >= 10
- npm 登录状态：`npm whoami` 确认已登录 `link1987` 组织账号
- 对 `@link1987` 组织有 publish 权限

## 包概览

| 包名 | 路径 | 发布内容 |
|------|------|----------|
| `@link1987/llm-byok` | `packages/llm-byok` | `dist/` + `src/generated/registry.json` |
| `@link1987/llm-byok-react` | `packages/llm-byok-react` | `dist/` |

**发布顺序：必须先发布 core，再发布 react**（react 的 peerDependency 依赖 core）。

## 发布步骤

### 1. 确认工作区干净

```bash
git status
```

确保没有未提交的更改，工作区干净。

### 2. 全量构建

```bash
# 构建 core（包含 registry 生成 + tsup 编译）
pnpm build:core

# 构建 react
pnpm --filter @link1987/llm-byok-react run build
```

或使用根目录一次性构建：

```bash
pnpm build
```

### 3. 运行检查

```bash
# 类型检查
pnpm -r run typecheck

# 单元测试（仅 core 有测试）
pnpm --filter @link1987/llm-byok run test
```

全部通过后再继续。

### 4. 本地验证打包内容

```bash
# 检查 core 包内容
pnpm --filter @link1987/llm-byok exec npm pack --dry-run

# 检查 react 包内容
pnpm --filter @link1987/llm-byok-react exec npm pack --dry-run
```

确认：
- `dist/` 目录存在且包含 `.js`, `.cjs`, `.d.ts`, `.d.cts` 文件
- core 包含 `src/generated/registry.json`
- core 包含 `dist/scripts/build-registry.js`（CLI 入口）
- 不含 `node_modules/`、`src/*.ts` 源码（react 包）、测试文件等

### 5. 更新版本号

在对应包的 `package.json` 中手动修改 `version` 字段。遵循 [semver](https://semver.org/)：

- **patch** `0.1.0 → 0.1.1`：bug 修复，无破坏性变更
- **minor** `0.1.0 → 0.2.0`：新增功能，向后兼容
- **major** `0.1.0 → 1.0.0`：破坏性变更

或使用 npm version 命令：

```bash
pnpm --filter @link1987/llm-byok exec npm version patch  # 或 minor, major
pnpm --filter @link1987/llm-byok-react exec npm version patch
```

> **注意：** 两个包版本号独立维护，不需要保持一致。

### 6. 发布到 npm

```bash
# 先发布 core
pnpm --filter @link1987/llm-byok publish --access public --no-git-checks

# 再发布 react
pnpm --filter @link1987/llm-byok-react publish --access public --no-git-checks
```

- `--access public`：scoped 包默认 private，需显式指定 public
- `--no-git-checks`：跳过 pnpm 的 git dirty 检查（版本号变更已包含在后续 commit 中）

如需发布 tag（如 `next`、`beta`）：

```bash
pnpm --filter @link1987/llm-byok publish --access public --tag next
```

### 7. 验证发布结果

```bash
npm view @link1987/llm-byok versions --json
npm view @link1987/llm-byok-react versions --json
```

确认新版本号出现在列表中。

### 8. 提交版本变更并打 tag

```bash
git add packages/llm-byok/package.json packages/llm-byok-react/package.json
git commit -m "chore: publish @link1987/llm-byok@x.y.z @link1987/llm-byok-react@x.y.z"
git tag @link1987/llm-byok@x.y.z
git tag @link1987/llm-byok-react@x.y.z
git push && git push --tags
```

将 `x.y.z` 替换为实际版本号。如果只发布了一个包，只打对应的 tag。

## 常见问题

### `workspace:*` 会被如何处理？

pnpm publish 时自动将 `workspace:*` 替换为实际版本号。例如 `@link1987/llm-byok` 的 peerDependency 中 `"@link1987/llm-byok": "workspace:*"` 会被替换为 `"^0.1.0"`。**无需手动修改。**

### 403 Forbidden？

- 确认 `npm whoami` 已登录
- 确认对 `@link1987` 组织有 publish 权限
- 首次发布需确认组织存在：`npm org ls link1987`

### 发布后发现问题需要撤回？

```bash
# 72 小时内可撤回（不删除，标记为 deprecated）
npm deprecate @link1987/llm-byok@x.y.z "描述原因"
```

撤回后重新发布**相同版本号**不可行（npm 不允许），需升版本重新发布。

### 只发布其中一个包？

可以。按上述步骤只操作对应包即可。但注意：如果 core 有 breaking change，react 包可能需要同步更新 peerDependency 版本范围。
