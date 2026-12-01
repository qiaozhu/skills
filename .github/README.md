# qiaozhu/skills 维护说明

本文件维护 fork 的同步与发布流程；根 `README.md`、`AGENTS.md`、`package.json`、`scripts/cli.ts` 等均保持与上游 `antfu/skills` 完全一致。本仓库发布通用 skills，不在其中写入某个业务项目的目录、框架固定版本或运行环境限制。

## 内容归属

| 内容 | 维护位置 | 更新方式 |
| --- | --- | --- |
| 上游通用 skills | `sources/`（脚本按需克隆，git-ignored）与对应 `skills/` | Git 合并上游 `antfu/skills` |
| 自有 / 附加完整 skill | `skills/yxzn-lib/`，注册到 `meta.ts` 的 `manual` | 专用脚本同步，禁止与上游输出重名 |
| 私有库同步脚本 | `scripts/sync-yxzn-lib.ts`、`yxzn-lib-sync.auth.example.json` | 随私有库输出格式单独维护 |
| 编码规范 | 根 `CODING_PRACTICES.md` | 直接覆盖更新；`AGENTS.md` 首行引入 `@CODING_PRACTICES.md`，`CLAUDE.md` 已有时首行引入 `@CODING_PRACTICES.md`、缺失时新建并写入 `@AGENTS.md` |
| 业务目录、依赖版本、构建与验证命令 | 业务项目的 `AGENTS.md` | 各业务项目维护 |

通用编码规范统一维护在 `CODING_PRACTICES.md`，不逐个改写上游 skills；通用 skills 应根据目标项目的实际依赖版本判断 API 适用性。

业务项目将 `.agents/skills/` 当作安装产物，不直接定制。更新前检查 Git 状态并保存已有改动，更新后审查 skills 和 `skills-lock.json` 的差异。

## 安装与业务项目更新

在业务项目根目录运行以下任一命令即可完成一站式安装（默认直接安装到 `.agents/skills`，不弹出 agent 选择提示；macOS / Linux 直接运行，Windows 请在 **Git Bash** 中执行）：

```bash
# 交互式一站式多选（↑↓ 移动、Space 勾选、Ctrl+A 全选、输入关键字搜索、Enter 确认）
curl -fsSL https://raw.githubusercontent.com/qiaozhu/skills/main/scripts/install.sh | sh

# 一键全选安装（跳过交互提示）
curl -fsSL https://raw.githubusercontent.com/qiaozhu/skills/main/scripts/install.sh | sh -s -- --all
```

单独安装或日常更新已安装 skills：

```bash
# 交互式自选、安装全部或指定 qiaozhu/skills
pnpx skills add qiaozhu/skills
pnpx skills add qiaozhu/skills --skill='*'
pnpx skills add qiaozhu/skills --skill yxzn-lib

# 在业务项目根目录更新项目级 skills（会同步各自原仓库的最新版本）
pnpx skills update --project --yes
```

`--project` 限定项目级安装；更新按来源记录执行，不能代替本地定制的合并工具。CLI 使用说明见 [skills](https://github.com/vercel-labs/skills)。

## 编码规范

[CODING_PRACTICES.md](../CODING_PRACTICES.md) 是通用编码规范文档，不属于 skill 安装目录，不会随 `skills update` 更新。若仅需单独更新 `CODING_PRACTICES.md`，运行以下命令会自动覆盖 `CODING_PRACTICES.md`，在 `AGENTS.md` 顶部插入 `@CODING_PRACTICES.md`（不存在则创建），并在 `CLAUDE.md` 已存在时顶部插入 `@CODING_PRACTICES.md`（已引入 `@CODING_PRACTICES.md` 或 `@AGENTS.md` 时跳过；不存在则新建并在首行写入 `@AGENTS.md`）：

```bash
curl -fsSL https://raw.githubusercontent.com/qiaozhu/skills/main/scripts/install.sh | sh -s -- --coding-only
```

## 同步与维护流程

### 1. 同步上游 `antfu/skills`

`origin` 为 `https://github.com/qiaozhu/skills.git`，`upstream` 为 `https://github.com/antfu/skills.git`。

```bash
git fetch upstream --prune
git merge upstream/main
```

合并遇到冲突时，完全采用上游变更（包括根目录文件），仅保留以下 fork 差异：

- `meta.ts`：在 `manual` 数组末尾追加 `'yxzn-lib'`。
- `.gitignore`：保留对本地凭据文件 `yxzn-lib-sync.auth.json` 的忽略规则。
- fork 独立文件：`skills/yxzn-lib/`、`scripts/sync-yxzn-lib.ts`、`scripts/install.sh`、`scripts/install.mjs`、`yxzn-lib-sync.auth.example.json`、`CODING_PRACTICES.md`、`CLAUDE.md` 与 `.github/README.md`。

上游合并后如依赖版本有更新，可执行以下指令同步本地 `node_modules`（`--ignore-scripts` 可跳过 `prepare` 自动克隆全部 `sources/`）：

```bash
pnpm install --frozen-lockfile --ignore-scripts
```

### 2. 同步 `yxzn-lib`

复制 `yxzn-lib-sync.auth.example.json` 为 `yxzn-lib-sync.auth.json` 并填入私有仓库地址与访问凭据（已在 `.gitignore` 中忽略，严禁提交），然后运行：

```bash
node scripts/sync-yxzn-lib.ts
# 或指定分支 / tag：
node scripts/sync-yxzn-lib.ts --ref main
```

脚本会克隆仓库到系统临时目录，将 `skills-dist` 复制到 `skills/yxzn-lib/` 并更新 `skills/yxzn-lib/SYNC.md`，结束后自动清理临时目录。

### 3. 上游文档源码工具（`scripts/cli.ts`）

上游使用 `scripts/cli.ts` 管理 `sources/`（git-ignored 的 blob-less 克隆目录，用于基于官方文档生成 skills）：

```bash
pnpm start init     # 克隆缺失的 sources/
pnpm start sync     # 拉取已克隆 sources/ 的最新文档
pnpm start check    # 检查 sources/ 落后上游多少提交
pnpm start cleanup  # 清理未在 meta.ts 注册的 sources/ 与 skills/
```

注意：`pnpm start cleanup` 会删除未注册在 `meta.ts` 中的 `skills/*` 目录，使用前确认 `yxzn-lib` 已包含在 `meta.ts` 的 `manual` 中。

## 新增自有 skills

在 `skills/<独立名称>/` 下维护完整 `SKILL.md` 及引用文件，并把名称注册到 `meta.ts` 的 `manual` 数组中，避免与上游 `sources` 或 `manual` 重名。修改目录名时同步更新 frontmatter 中的 `name`，避免安装名称冲突。

## 发布前检查

```bash
pnpm lint
git diff --check
git diff --name-status upstream/main HEAD
git status --short
```

确认上游文件未被意外改动、工作区无残留冲突或敏感文件（如 `yxzn-lib-sync.auth.json`）后，再提交并推送到远端：

```bash
git push origin main
```
