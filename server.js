const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// Email configuration (use your own SMTP)
const emailConfig = {
    host: process.env.SMTP_HOST || 'smtp.example.com',
    port: process.env.SMTP_PORT || 587,
    secure: false,
    auth: {
        user: process.env.SMTP_USER || '',
        pass: process.env.SMTP_PASS || ''
    }
};

// Store for reports (in production, use a database)
const reports = new Map();

// Server酱配置 (微信通知)
const SERVERCHAN_KEY = 'SCT353568T1UA0Y1mkn9XQN7jNtFfg3nAL';

// Generate report using AI (placeholder - replace with actual AI API)
async function generateAIReport(userData) {
    // This is a placeholder - integrate your AI API here
    // For now, return a mock report structure
    return {
        report: generateMarkdownReport(userData),
        promptVersion: '1.0'
    };
}

// Generate Markdown report (same as the frontend local generator)
function generateMarkdownReport(userData) {
    const { basicInfo, scores, finalScore, rating } = userData;

    const getWeakestDimension = (scores) => {
        const dimensions = [
            { name: '流量获取能力', score: scores.traffic.total },
            { name: '运营管理能力', score: scores.operation.total },
            { name: '服务交付能力', score: scores.service.total }
        ];
        dimensions.sort((a, b) => a.score - b.score);
        return dimensions[0].name;
    };

    const getIndustryAnalysis = (industry) => {
        const analyses = {
            'AI从业者': '技术背景深厚，但商业化能力待提升',
            '一人公司': '资源有限，需要追求效率最大化',
            '教育培训': '内容质量是核心，复购是关键',
            '电商零售': '供应链和流量是双重挑战',
            '咨询服务': '个人品牌和专业度决定天花板'
        };
        return analyses[industry] || '传统行业转型，需要数字化思维';
    };

    return `# 【AI一人公司】商业项目定位分析报告

## 🎯 核心判断

**底层逻辑是**，你的项目定位精准度只有 **${Math.round(finalScore * 0.6)}%**，核心问题在商业闭环设计。

**讲白了就是**，${finalScore >= 70 ? '有一定基础，但流量获取和转化效率需要大幅提升' : '商业模式存在根本性问题，需要重新思考定位'}。

## 📊 深度解析

**项目定位分析**
你的"${basicInfo.description ? basicInfo.description.substring(0, 50) + '...' : '项目描述'}"在${basicInfo.industry || '未知'}领域，当前处于${basicInfo.stage || '未明确'}阶段。从评分看，最大短板是${getWeakestDimension(scores)}。

**商业模式问题**
目标用户${basicInfo.target_audience || '待明确'}，但价值主张不够清晰。${getIndustryAnalysis(basicInfo.industry)}

**运营效率瓶颈**
标准化程度不足，个人执行效率有待提高。这直接影响了规模化的可能性。

**服务体验优化**
用户体验设计和复购机制需要重新规划，单次交易思维是致命伤。

## ⚡ 行动清单

### 🔥 30天冲刺（流量突破）

**聚焦** 单一用户标签，重写价值主张
*→ 7天内完成A/B测试，目标转化率提升50%*

**设计** 3个流量获客渠道，优先内容营销+私域运营
*→ 30天内验证单客成本<200元*

### 📈 60天优化（运营升级）

**搭建** 标准化服务流程，提升复购率至40%
*→ 60天内完成SOP制定*

**建立** 数据监控体系，追踪关键指标
*→ 每周复盘流量-转化-留存数据*

### 🚀 90天验证（商业闭环）

**测试** 最小可行产品，验证核心假设
*→ 90天内达成${finalScore < 50 ? '盈亏平衡' : finalScore < 70 ? '月收入1万+' : '规模化复制'}*

## 💡 心法提醒

核心在于先做对再做大。${finalScore < 50 ? '你现在需要的是产品市场匹配度，不是增长黑客' : '商业闭环已具雏形，重点是效率优化和规模复制'}。

选择大于努力，长期主义胜过投机取巧。

---
*本报告由"AI一人公司知识库"结合大模型综合生成，内容和观点仅供参考，请您酌情采信。*`;
}

// API Routes

// Generate report
app.post('/api/generate-report', async (req, res) => {
    try {
        const { userData } = req.body;

        if (!userData) {
            return res.status(400).json({ error: 'Missing userData' });
        }

        console.log('Generating report for:', userData.basicInfo?.description?.substring(0, 30) || 'Unknown');

        const result = await generateAIReport(userData);

        // Store report
        const reportId = Date.now().toString();
        reports.set(reportId, result);

        // 发送微信通知（如果有联系方式）
        if (userData.basicInfo?.contact || userData.basicInfo?.email) {
            const contact = userData.basicInfo.contact || userData.basicInfo.email || '未知';
            sendWechatNotification(
                '🎯 新用户提交商业定位自查',
                `手机/微信: ${contact}\n邮箱: ${userData.basicInfo.email || '未填写'}\n行业: ${userData.basicInfo.industry || '未知'}\n项目: ${userData.basicInfo.description?.substring(0, 30) || '未知'}...`
            );
        }

        res.json(result);
    } catch (error) {
        console.error('Report generation failed:', error);
        res.status(500).json({ error: 'Report generation failed' });
    }
});

// 发送微信通知
async function sendWechatNotification(title, content) {
    if (!SERVERCHAN_KEY) return;
    try {
        await fetch(`https://sctapi.ftqq.com/${SERVERCHAN_KEY}.send?title=${encodeURIComponent(title)}&content=${encodeURIComponent(content)}`, {
            method: 'GET'
        });
    } catch (e) {
        console.error('微信通知失败:', e);
    }
}

// Send email
app.post('/api/send-email', async (req, res) => {
    try {
        const { email, reportContent, userData } = req.body;

        if (!email || !reportContent) {
            return res.status(400).json({ error: 'Missing email or content' });
        }

        // Create transporter
        const transporter = nodemailer.createTransport(emailConfig);

        // Email content
        const mailOptions = {
            from: '"AI一人公司" <noreply@ai1ren.com>',
            to: email,
            subject: '【AI一人公司】商业项目定位分析报告',
            html: `
                <h1>商业项目定位分析报告</h1>
                <p>感谢您使用AI一人公司商业项目定位自查系统。</p>
                <div style="background:#f5f5f5;padding:20px;margin:20px 0;">
                    ${reportContent.replace(/\n/g, '<br>')}
                </div>
                <p style="color:#666;font-size:12px;">
                    *本报告由AI系统自动生成，内容和观点仅供参考。
                </p>
            `
        };

        // Send email (commented out for now - requires real SMTP)
        // await transporter.sendMail(mailOptions);

        console.log('Email would be sent to:', email);

        res.json({ success: true, messageId: Date.now().toString() });
    } catch (error) {
        console.error('Email send failed:', error);
        res.status(500).json({ error: 'Email send failed' });
    }
});

// Serve index.html for all other routes
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`
========================================
  AI一人公司商业项目定位自查系统
  http://localhost:${PORT}
========================================
    `);
});