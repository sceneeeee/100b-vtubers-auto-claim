# 100B VTubers 自动化领包

[**安装油猴脚本**](https://raw.githubusercontent.com/sceneeeee/100b-vtubers-auto-claim/main/100bv-market.user.js) · [查看源码](./100bv-market.user.js) · [打开 100B VTubers](https://laplace.live/100bv)

在 LAPLACE 的 **100B VTubers** 简体中文市场里自动领取基础包和货架卡包。首次进入市场时检查一次，每轮结束 5 分钟后再检查。脚本只点击可用的「领取」或「免费领取」按钮，跳过已领取、冷却中和未解锁的卡包，不自动拆包。

## 安装与使用

1. 安装 [Tampermonkey（篡改猴）](https://www.tampermonkey.net/)。Chrome 用户请在扩展详情中打开[允许用户脚本](https://www.tampermonkey.net/faq.php?locale=zh&q=Q209)。
2. 点击[安装脚本](https://raw.githubusercontent.com/sceneeeee/100b-vtubers-auto-claim/main/100bv-market.user.js)，在 Tampermonkey 页面确认安装。如果只看到源码，复制全文到油猴的「添加新脚本」编辑器，替换默认内容并保存。
3. 刷新 [100B VTubers](https://laplace.live/100bv)，进入「市场」，保持这个标签页打开。建议只开一个市场页。

右下角的 **自动领包** 按钮会显示下次检查时间。点击可暂停或恢复，鼠标悬停可查看上次点击的卡包。是否成功领取以游戏内显示为准。

## 常见问题

- **倒计时归零了，为什么没立即领？** 货架和基础包有各自的倒计时。脚本按 5 分钟间隔检查，卡包会等到下一轮再领。
- **后台运行会延迟吗？** 浏览器可能限制后台计时。切回标签页时，如果已到检查时间，脚本会补查。关闭页面或电脑休眠期间不会运行。
- **看不到按钮？** 确认脚本已启用，游戏语言为简体中文，当前页面为「市场」。若网站改版，请在 [Issues](https://github.com/sceneeeee/100b-vtubers-auto-claim/issues) 附上浏览器版本和已遮挡个人信息的截图。

脚本在浏览器内运行，无需填写 Cookie 或令牌。它通过页面按钮操作，不直接调用游戏接口。本项目由玩家独立维护，使用前请确认符合平台规则。
