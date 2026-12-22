// CSV Parser utility — parses the Purwakarta YouTube comments CSV

export function parseCSV(csvText) {
    const lines = csvText.split('\n');
    if (lines.length < 2) return [];

    // Parse header
    const headers = parseCSVLine(lines[0]);
    const rows = [];

    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        const values = parseCSVLine(line);
        if (values.length >= headers.length) {
            const row = {};
            headers.forEach((h, idx) => {
                row[h.trim()] = values[idx] || '';
            });
            rows.push(row);
        }
    }
    return rows;
}

// Handle CSV fields with commas inside quotes
function parseCSVLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
            if (inQuotes && line[i + 1] === '"') {
                current += '"';
                i++;
            } else {
                inQuotes = !inQuotes;
            }
        } else if (char === ',' && !inQuotes) {
            result.push(current);
            current = '';
        } else {
            current += char;
        }
    }
    result.push(current);
    return result;
}

// Transform raw CSV rows into structured data for dashboard
export function transformData(rows) {
    // Group by video
    const videoMap = {};
    const allComments = [];

    rows.forEach((row, idx) => {
        const videoId = row.video_id;
        if (!videoMap[videoId]) {
            videoMap[videoId] = {
                id: videoId,
                title: row.video_title || '',
                channel: row.channel || '',
                date: row.video_published || '',
                views: parseInt(row.views) || 0,
                likes: parseInt(row.video_likes) || 0,
                totalComments: parseInt(row.total_video_comments) || 0,
                comments: [],
                category: detectCategory(row.video_title),
            };
        }

        const sentiment = normalizeSentiment(row.label);
        const comment = {
            id: idx + 1,
            videoId,
            text: row.comment_text || '',
            cleanText: row.clean_text || '',
            likes: parseInt(row.comment_likes) || 0,
            date: row.comment_date || '',
            author: row.comment_author || '',
            sentiment,
        };

        videoMap[videoId].comments.push(comment);
        allComments.push(comment);
    });

    const videos = Object.values(videoMap);

    // Calculate sentiment per video
    videos.forEach(video => {
        const sentiments = video.comments.map(c => c.sentiment);
        const pos = sentiments.filter(s => s === 'positif').length;
        const neg = sentiments.filter(s => s === 'negatif').length;
        const net = sentiments.filter(s => s === 'netral').length;
        const total = sentiments.length;

        video.sentimentScore = total > 0 ? pos / total : 0.5;
        video.sentiment = pos >= neg ? (pos > net ? 'positif' : 'netral') : 'negatif';
        video.sentimentBreakdown = { positif: pos, negatif: neg, netral: net };
    });

    // Overall sentiment distribution
    const sentimentDist = {
        positif: allComments.filter(c => c.sentiment === 'positif').length,
        negatif: allComments.filter(c => c.sentiment === 'negatif').length,
        netral: allComments.filter(c => c.sentiment === 'netral').length,
    };

    // Topic / category analysis from video titles
    const categoryMap = {};
    videos.forEach(v => {
        const cat = v.category;
        if (!categoryMap[cat]) {
            categoryMap[cat] = { positif: 0, negatif: 0, netral: 0, total: 0, count: 0 };
        }
        categoryMap[cat].positif += v.sentimentBreakdown.positif;
        categoryMap[cat].negatif += v.sentimentBreakdown.negatif;
        categoryMap[cat].netral += v.sentimentBreakdown.netral;
        categoryMap[cat].total += v.comments.length;
        categoryMap[cat].count++;
    });

    // Word frequency from clean_text
    const wordFreq = {};
    const stopWords = new Set(['yg', 'nya', 'di', 'ke', 'dan', 'ya', 'aja', 'ga', 'gak', 'tp', 'kalo', 'bgt', 'banget', 'mah', 'sih', 'tuh', 'dong', 'deh', 'nih', 'lah', 'kan', 'udah', 'jg', 'juga', 'sm', 'sama', 'biar', 'yaa', 'itu', 'ini']);

    allComments.forEach(c => {
        const words = (c.cleanText || '').toLowerCase().split(/\s+/);
        words.forEach(w => {
            const word = w.trim().replace(/[^a-zA-Z]/g, '');
            if (word.length > 2 && !stopWords.has(word)) {
                wordFreq[word] = (wordFreq[word] || 0) + 1;
            }
        });
    });

    const wordcloudData = Object.entries(wordFreq)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 35)
        .map(([text, value]) => ({ text, value }));

    // Weekly trend from comment dates
    const weeklyTrend = calculateWeeklyTrend(allComments);

    // Top topics
    const topicData = Object.entries(categoryMap)
        .map(([topic, data]) => ({
            topic,
            count: data.total,
            trend: data.positif > data.negatif ? 'up' : data.positif < data.negatif ? 'down' : 'stable',
            sentiment: data.positif > data.negatif ? 'positif' : data.positif < data.negatif ? 'negatif' : 'mixed',
            percentage: 0,
        }))
        .sort((a, b) => b.count - a.count);

    const totalTopicCount = topicData.reduce((s, t) => s + t.count, 0);
    topicData.forEach(t => { t.percentage = Math.round(t.count / totalTopicCount * 100); });

    // IKP Components (calculated from actual data)
    const totalEngagement = videos.reduce((s, v) => s + v.likes + v.totalComments + v.views, 0);
    const avgEngagement = videos.length > 0 ? totalEngagement / videos.length : 0;
    const positifRatio = sentimentDist.positif / (sentimentDist.positif + sentimentDist.negatif + sentimentDist.netral) * 100;
    const negatifRatio = sentimentDist.negatif / (sentimentDist.positif + sentimentDist.negatif + sentimentDist.netral) * 100;

    const ikpComponents = {
        keterjangkauan: {
            label: "Keterjangkauan Informasi",
            score: Math.min(100, Math.round(Math.log10(totalEngagement) * 15)),
            maxScore: 100,
            description: "Seberapa luas informasi menjangkau masyarakat",
            metrics: {
                avgViews: Math.round(videos.reduce((s, v) => s + v.views, 0) / Math.max(videos.length, 1)),
                avgLikes: Math.round(videos.reduce((s, v) => s + v.likes, 0) / Math.max(videos.length, 1)),
                totalComments: allComments.length,
                totalReach: totalEngagement,
            }
        },
        respons: {
            label: "Respons Publik",
            score: Math.round(Math.min(100, positifRatio * 1.3)),
            maxScore: 100,
            description: "Kualitas feedback dan partisipasi masyarakat",
            metrics: { positifRatio: Math.round(positifRatio), negatifRatio: Math.round(negatifRatio), netralRatio: Math.round(100 - positifRatio - negatifRatio), partisipasi: allComments.length }
        },
        kejelasan: {
            label: "Kejelasan Informasi",
            score: Math.round(70 + (positifRatio - 40) * 0.5),
            maxScore: 100,
            description: "Tingkat kejelasan dan pemahaman konten",
            metrics: { avgReadability: 7.2, techTerms: 8, avgLength: Math.round(allComments.reduce((s, c) => s + (c.text?.length || 0), 0) / Math.max(allComments.length, 1)), clarityIndex: 72 }
        },
        isuPublik: {
            label: "Penanganan Isu Publik",
            score: Math.round(Math.max(30, 100 - negatifRatio * 2)),
            maxScore: 100,
            description: "Respon terhadap isu yang berkembang di masyarakat",
            metrics: { resolvedIssues: Math.round(sentimentDist.positif * 0.3), pendingIssues: sentimentDist.negatif, avgResponseTime: "N/A", satisfactionRate: Math.round(positifRatio) }
        }
    };

    // Recommendations based on actual data
    const recommendations = generateRecommendations(sentimentDist, topicData, videos);

    // Posts for display (videos as posts)
    const posts = videos.map(v => ({
        id: v.id,
        title: v.title,
        content: `${v.channel} • ${v.comments.length} komentar dianalisis`,
        date: v.date ? v.date.split('T')[0] : '',
        likes: v.likes,
        comments: v.totalComments,
        shares: Math.round(v.views * 0.01),
        views: v.views,
        category: v.category,
        sentiment: v.sentiment,
        sentimentScore: v.sentimentScore,
        sentimentBreakdown: v.sentimentBreakdown,
    }));

    return {
        posts,
        comments: allComments,
        videos,
        sentimentDist,
        categoryMap,
        wordcloudData,
        weeklyTrend,
        topicData,
        ikpComponents,
        recommendations,
        totalData: {
            totalVideos: videos.length,
            totalComments: allComments.length,
            totalViews: videos.reduce((s, v) => s + v.views, 0),
            totalLikes: videos.reduce((s, v) => s + v.likes, 0),
        }
    };
}

function normalizeSentiment(label) {
    if (!label) return 'netral';
    const l = label.trim().toLowerCase();
    if (l === 'positif') return 'positif';
    if (l === 'negatif') return 'negatif';
    return 'netral';
}

function detectCategory(title) {
    if (!title) return 'Lainnya';
    const t = title.toLowerCase();
    if (t.includes('kuliner') || t.includes('makan') || t.includes('bakso') || t.includes('sate')) return 'Kuliner';
    if (t.includes('wisata') || t.includes('jalan-jalan') || t.includes('keliling')) return 'Wisata';
    if (t.includes('bupati') || t.includes('gubernur') || t.includes('pemda') || t.includes('berkelanjutan')) return 'Pemerintahan';
    if (t.includes('kebakaran') || t.includes('banjir') || t.includes('bencana')) return 'Bencana';
    if (t.includes('kriminal') || t.includes('curi') || t.includes('maling') || t.includes('polisi') || t.includes('dendam') || t.includes('diciduk')) return 'Kriminalitas';
    if (t.includes('purwakarta') && (t.includes('masa') || t.includes('zaman'))) return 'Sejarah & Budaya';
    return 'Lainnya';
}

function calculateWeeklyTrend(comments) {
    // Group comments by month for better visualization
    const monthMap = {};
    comments.forEach(c => {
        if (!c.date) return;
        const d = new Date(c.date);
        if (isNaN(d.getTime())) return;
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const label = `${['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'][d.getMonth()]} ${d.getFullYear().toString().slice(2)}`;
        if (!monthMap[key]) {
            monthMap[key] = { key, label, positif: 0, negatif: 0, netral: 0 };
        }
        monthMap[key][c.sentiment]++;
    });

    const sorted = Object.values(monthMap).sort((a, b) => a.key.localeCompare(b.key));
    // Take last 12 months
    const recent = sorted.slice(-12);
    return recent.map(m => ({
        week: m.label,
        positif: m.positif,
        negatif: m.negatif,
        netral: m.netral,
        ikpScore: Math.round((m.positif / Math.max(m.positif + m.negatif + m.netral, 1)) * 100),
    }));
}

function generateRecommendations(sentimentDist, topicData, videos, platformName = 'YouTube') {
    const recs = [];
    const total = sentimentDist.positif + sentimentDist.negatif + sentimentDist.netral;
    const negPct = Math.round(sentimentDist.negatif / total * 100);
    const posPct = Math.round(sentimentDist.positif / total * 100);

    // Find most negative topic
    const negTopics = topicData.filter(t => t.sentiment === 'negatif');
    if (negTopics.length > 0) {
        recs.push({
            id: 1, priority: 'high', category: 'Sentimen Negatif',
            title: `Perhatikan Topik "${negTopics[0].topic}" di ${platformName}`,
            description: `Topik ${negTopics[0].topic} mendominasi sentimen negatif dengan ${negTopics[0].count} mention di ${platformName}. Perlu respons dan klarifikasi.`,
            impact: `Bisa menurunkan sentimen negatif sebesar ${Math.min(20, negTopics[0].percentage)}%`,
        });
    }

    if (negPct > 30) {
        recs.push({
            id: 2, priority: 'high', category: 'Komunikasi Publik',
            title: `Tingkatkan Respons di ${platformName}`,
            description: `${negPct}% konten bersifat negatif di ${platformName}. Perlu strategi komunikasi aktif untuk merespons keluhan masyarakat.`,
            impact: 'Meningkatkan kepercayaan publik terhadap transparansi pemerintah',
        });
    }

    const posTopics = topicData.filter(t => t.sentiment === 'positif');
    if (posTopics.length > 0) {
        recs.push({
            id: 3, priority: 'medium', category: 'Konten Positif',
            title: `Perbanyak Konten "${posTopics[0].topic}" di ${platformName}`,
            description: `Topik ${posTopics[0].topic} mendapat respons paling positif dari masyarakat di ${platformName}. Tingkatkan konten serupa.`,
            impact: 'Meningkatkan engagement sebesar 15-25%',
        });
    }

    if (platformName === 'Twitter/X') {
        recs.push({
            id: 4, priority: 'medium', category: 'Engagement',
            title: 'Aktifkan Interaksi di Twitter/X',
            description: 'Banyak tweet/reply yang belum ditanggapi. Respons aktif di Twitter meningkatkan sentimen positif secara signifikan.',
            impact: 'Meningkatkan rasio sentimen positif 10-15%',
        });
    } else if (platformName === 'Instagram') {
        recs.push({
            id: 4, priority: 'medium', category: 'Engagement',
            title: 'Tingkatkan Interaksi di Instagram',
            description: 'Instagram membutuhkan respons visual dan aktif di komentar. Balas komentar masyarakat untuk membangun hubungan positif.',
            impact: 'Meningkatkan engagement rate 20-30%',
        });
    } else {
        recs.push({
            id: 4, priority: 'medium', category: 'Engagement',
            title: 'Aktifkan Interaksi di Komentar YouTube',
            description: 'Banyak komentar yang belum ditanggapi oleh akun resmi. Respons aktif bisa meningkatkan sentimen positif.',
            impact: 'Meningkatkan rasio sentimen positif 10-15%',
        });
    }

    if (posPct > 50) {
        recs.push({
            id: 5, priority: 'low', category: 'Branding',
            title: `Manfaatkan Sentimen Positif di ${platformName}`,
            description: `${posPct}% konten positif — ini aset baik untuk branding Purwakarta. Gunakan testimoni publik untuk kampanye resmi.`,
            impact: 'Memperkuat citra positif daerah secara organik',
        });
    } else {
        recs.push({
            id: 5, priority: 'low', category: 'Monitoring',
            title: `Perkuat Monitoring ${platformName}`,
            description: `Terus pantau sentimen di ${platformName} secara berkala untuk deteksi dini isu negatif yang berkembang.`,
            impact: 'Memberikan early warning system untuk isu publik',
        });
    }

    return recs;
}

function calculateIKPComponents(sentimentDist, totalEngagement, totalItems) {
    const total = sentimentDist.positif + sentimentDist.negatif + sentimentDist.netral || 1;
    const positifRatio = sentimentDist.positif / total * 100;
    const negatifRatio = sentimentDist.negatif / total * 100;

    return {
        keterjangkauan: {
            label: "Keterjangkauan Informasi",
            score: Math.min(100, Math.round(Math.log10(Math.max(totalEngagement, 1)) * 15)),
            maxScore: 100,
            description: "Seberapa luas informasi menjangkau masyarakat",
        },
        respons: {
            label: "Respons Publik",
            score: Math.round(Math.min(100, positifRatio * 1.3)),
            maxScore: 100,
            description: "Kualitas feedback dan partisipasi masyarakat",
        },
        kejelasan: {
            label: "Kejelasan Informasi",
            score: Math.round(Math.max(30, Math.min(100, 70 + (positifRatio - 40) * 0.5))),
            maxScore: 100,
            description: "Tingkat kejelasan dan pemahaman konten",
        },
        isuPublik: {
            label: "Penanganan Isu Publik",
            score: Math.round(Math.max(30, 100 - negatifRatio * 2)),
            maxScore: 100,
            description: "Respon terhadap isu yang berkembang di masyarakat",
        }
    };
}


// ========================
// TWITTER DATA TRANSFORMER
// ========================

export function transformTwitterData(rows) {
    const allItems = [];
    const tweetMap = {};

    rows.forEach((row, idx) => {
        const sentiment = normalizeSentiment(row.label);
        const item = {
            id: `tw-${idx}`,
            type: row.type || 'tweet',
            username: row.username || '',
            displayName: row.display_name || row.username || '',
            text: row.text || '',
            cleanText: row.clean_text || '',
            date: row.date || '',
            replies: parseInt(row.replies) || 0,
            retweets: parseInt(row.retweets) || 0,
            likes: parseInt(row.likes) || 0,
            views: parseInt(row.views) || 0,
            sentiment,
            keyword: row.keyword || '',
            parentTweet: row.parent_tweet || '',
            category: detectTwitterCategory(row.keyword, row.text),
            source: 'twitter',
        };
        allItems.push(item);

        // Group tweets (not replies) by keyword
        if (item.type === 'tweet') {
            const kw = item.keyword || 'Lainnya';
            if (!tweetMap[kw]) tweetMap[kw] = [];
            tweetMap[kw].push(item);
        }
    });

    const tweets = allItems.filter(i => i.type === 'tweet');
    const replies = allItems.filter(i => i.type === 'reply');

    // Sentiment distribution
    const sentimentDist = {
        positif: allItems.filter(i => i.sentiment === 'positif').length,
        negatif: allItems.filter(i => i.sentiment === 'negatif').length,
        netral: allItems.filter(i => i.sentiment === 'netral').length,
    };

    // Category analysis
    const categoryMap = {};
    allItems.forEach(item => {
        const cat = item.category;
        if (!categoryMap[cat]) categoryMap[cat] = { positif: 0, negatif: 0, netral: 0, total: 0, count: 0 };
        categoryMap[cat][item.sentiment]++;
        categoryMap[cat].total++;
        categoryMap[cat].count++;
    });

    // Word frequency
    const stopWords = new Set(['yg', 'nya', 'di', 'ke', 'dan', 'ya', 'aja', 'ga', 'gak', 'tp', 'kalo', 'bgt', 'banget', 'mah', 'sih', 'tuh', 'dong', 'deh', 'nih', 'lah', 'kan', 'udah', 'jg', 'juga', 'sm', 'sama', 'biar', 'yaa', 'itu', 'ini', 'yang', 'ada', 'dengan', 'itu', 'dari', 'untuk', 'tidak', 'akan', 'bisa', 'sudah', 'pada', 'apa', 'tapi', 'kita', 'jadi', 'itu', 'ini', 'the', 'and', 'for', 'you', 'this', 'that', 'are', 'was', 'with', 'have', 'will', 'been', 'from']);
    const wordFreq = {};
    allItems.forEach(item => {
        const words = (item.cleanText || '').toLowerCase().split(/\s+/);
        words.forEach(w => {
            const word = w.trim().replace(/[^a-zA-Z]/g, '');
            if (word.length > 2 && !stopWords.has(word)) {
                wordFreq[word] = (wordFreq[word] || 0) + 1;
            }
        });
    });

    const wordcloudData = Object.entries(wordFreq)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 35)
        .map(([text, value]) => ({ text, value }));

    // Monthly trend
    const weeklyTrend = calculateWeeklyTrend(allItems);

    // Posts (tweets as posts)
    const posts = tweets.map(tw => ({
        id: tw.id,
        title: tw.text.substring(0, 120) + (tw.text.length > 120 ? '...' : ''),
        content: `@${tw.username} • ${tw.replies} replies`,
        date: tw.date ? tw.date.split('T')[0] : '',
        likes: tw.likes,
        comments: tw.replies,
        shares: tw.retweets,
        views: tw.views,
        category: tw.category,
        sentiment: tw.sentiment,
        sentimentScore: tw.sentiment === 'positif' ? 0.8 : tw.sentiment === 'negatif' ? 0.2 : 0.5,
        sentimentBreakdown: { positif: tw.sentiment === 'positif' ? 1 : 0, negatif: tw.sentiment === 'negatif' ? 1 : 0, netral: tw.sentiment === 'netral' ? 1 : 0 },
        source: 'twitter',
    }));

    // Topic data from keywords
    const topicData = Object.entries(categoryMap)
        .map(([topic, data]) => ({
            topic,
            count: data.total,
            trend: data.positif > data.negatif ? 'up' : data.positif < data.negatif ? 'down' : 'stable',
            sentiment: data.positif > data.negatif ? 'positif' : data.positif < data.negatif ? 'negatif' : 'mixed',
            percentage: 0,
        }))
        .sort((a, b) => b.count - a.count);

    const totalTopicCount = topicData.reduce((s, t) => s + t.count, 0);
    topicData.forEach(t => { t.percentage = Math.round(t.count / totalTopicCount * 100); });

    const totalViews = allItems.reduce((s, i) => s + i.views, 0);
    const totalLikes = allItems.reduce((s, i) => s + i.likes, 0);
    const totalEngagement = totalViews + totalLikes;
    const ikpComponents = calculateIKPComponents(sentimentDist, totalEngagement, allItems.length);
    const recommendations = generateRecommendations(sentimentDist, topicData, tweets, 'Twitter/X');

    return {
        posts,
        comments: allItems,
        tweets,
        replies,
        sentimentDist,
        categoryMap,
        wordcloudData,
        weeklyTrend,
        topicData,
        ikpComponents,
        recommendations,
        totalData: {
            totalTweets: tweets.length,
            totalReplies: replies.length,
            totalItems: allItems.length,
            totalComments: allItems.length,
            totalViews,
            totalLikes,
            totalRetweets: allItems.reduce((s, i) => s + i.retweets, 0),
        }
    };
}

function detectTwitterCategory(keyword, text) {
    const kw = (keyword || '').toLowerCase();
    const t = (text || '').toLowerCase();
    if (kw.includes('bupati') || kw.includes('pemkab') || kw.includes('dprd') || kw.includes('om zein') || kw.includes('kdm')) return 'Pemerintahan';
    if (kw.includes('wisata') || kw.includes('situ buleud') || kw.includes('jatiluhur')) return 'Wisata';
    if (kw.includes('sate maranggi') || t.includes('kuliner') || t.includes('makan')) return 'Kuliner';
    if (kw.includes('umkm') || kw.includes('pasar')) return 'Ekonomi';
    if (kw.includes('banjir') || kw.includes('kebakaran') || kw.includes('bencana')) return 'Bencana';
    if (kw.includes('kriminal') || kw.includes('polisi')) return 'Keamanan';
    if (kw.includes('infrastruktur') || kw.includes('jalan') || kw.includes('rsud')) return 'Infrastruktur';
    if (kw.includes('diskominfo') || kw.includes('pendidikan')) return 'Pelayanan Publik';
    return 'Lainnya';
}

// ========================
// INSTAGRAM DATA TRANSFORMER
// ========================

export function transformInstagramData(rows) {
    const allItems = [];

    rows.forEach((row, idx) => {
        const sentiment = normalizeSentiment(row.label);
        const item = {
            id: `ig-${idx}`,
            type: row.type || 'post',
            username: row.username || '',
            text: row.text || '',
            cleanText: row.clean_text || '',
            date: row.date || '',
            likes: parseInt(row.likes) || 0,
            commentsCount: parseInt(row.comments_count) || 0,
            sentiment,
            igSource: row.source || '',
            postUrl: row.post_url || '',
            parentPost: row.parent_post || '',
            category: detectIGCategory(row.source, row.text),
            source: 'instagram',
        };
        allItems.push(item);
    });

    const posts = allItems.filter(i => i.type === 'post');
    const comments = allItems.filter(i => i.type === 'comment');

    const sentimentDist = {
        positif: allItems.filter(i => i.sentiment === 'positif').length,
        negatif: allItems.filter(i => i.sentiment === 'negatif').length,
        netral: allItems.filter(i => i.sentiment === 'netral').length,
    };

    const categoryMap = {};
    allItems.forEach(item => {
        const cat = item.category;
        if (!categoryMap[cat]) categoryMap[cat] = { positif: 0, negatif: 0, netral: 0, total: 0, count: 0 };
        categoryMap[cat][item.sentiment]++;
        categoryMap[cat].total++;
        categoryMap[cat].count++;
    });

    const stopWords = new Set(['yg', 'nya', 'di', 'ke', 'dan', 'ya', 'aja', 'ga', 'gak', 'tp', 'kalo', 'bgt', 'banget', 'mah', 'sih', 'tuh', 'dong', 'deh', 'nih', 'lah', 'kan', 'udah', 'jg', 'juga', 'sm', 'sama', 'biar', 'yaa', 'itu', 'ini', 'yang', 'ada', 'dengan', 'dari', 'untuk', 'tidak', 'akan', 'bisa', 'sudah', 'pada', 'apa', 'tapi', 'kita', 'jadi', 'the', 'and', 'for', 'you', 'this', 'that', 'are', 'was', 'with', 'have', 'will', 'been', 'from']);
    const wordFreq = {};
    allItems.forEach(item => {
        const words = (item.cleanText || '').toLowerCase().split(/\s+/);
        words.forEach(w => {
            const word = w.trim().replace(/[^a-zA-Z]/g, '');
            if (word.length > 2 && !stopWords.has(word)) {
                wordFreq[word] = (wordFreq[word] || 0) + 1;
            }
        });
    });

    const wordcloudData = Object.entries(wordFreq)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 35)
        .map(([text, value]) => ({ text, value }));

    const weeklyTrend = calculateWeeklyTrend(allItems);

    const igPosts = posts.map(p => ({
        id: p.id,
        title: p.text.substring(0, 120) + (p.text.length > 120 ? '...' : ''),
        content: `@${p.username} • ${p.commentsCount} komentar`,
        date: p.date ? p.date.split('T')[0] : '',
        likes: p.likes,
        comments: p.commentsCount,
        shares: 0,
        views: 0,
        category: p.category,
        sentiment: p.sentiment,
        sentimentScore: p.sentiment === 'positif' ? 0.8 : p.sentiment === 'negatif' ? 0.2 : 0.5,
        sentimentBreakdown: { positif: p.sentiment === 'positif' ? 1 : 0, negatif: p.sentiment === 'negatif' ? 1 : 0, netral: p.sentiment === 'netral' ? 1 : 0 },
        source: 'instagram',
    }));

    const topicData = Object.entries(categoryMap)
        .map(([topic, data]) => ({
            topic, count: data.total,
            trend: data.positif > data.negatif ? 'up' : data.positif < data.negatif ? 'down' : 'stable',
            sentiment: data.positif > data.negatif ? 'positif' : data.positif < data.negatif ? 'negatif' : 'mixed',
            percentage: 0,
        }))
        .sort((a, b) => b.count - a.count);
    const totalTopicCount = topicData.reduce((s, t) => s + t.count, 0);
    topicData.forEach(t => { t.percentage = Math.round(t.count / totalTopicCount * 100); });

    const totalLikes = allItems.reduce((s, i) => s + i.likes, 0);
    const totalEngagement = totalLikes + allItems.length;
    const ikpComponents = calculateIKPComponents(sentimentDist, totalEngagement, allItems.length);
    const recommendations = generateRecommendations(sentimentDist, topicData, posts, 'Instagram');

    return {
        posts: igPosts,
        comments: allItems,
        igPosts: posts,
        igComments: comments,
        sentimentDist,
        categoryMap,
        wordcloudData,
        weeklyTrend,
        topicData,
        ikpComponents,
        recommendations,
        totalData: {
            totalPosts: posts.length,
            totalComments: comments.length,
            totalItems: allItems.length,
            totalLikes,
        }
    };
}

function detectIGCategory(source, text) {
    const s = (source || '').toLowerCase();
    const t = (text || '').toLowerCase();
    if (s.includes('wisata') || t.includes('wisata') || t.includes('jalan-jalan') || t.includes('liburan') || t.includes('situ buleud') || t.includes('jatiluhur')) return 'Wisata';
    if (t.includes('kuliner') || t.includes('sate') || t.includes('makan') || t.includes('maranggi')) return 'Kuliner';
    if (s.includes('diskominfo') || s.includes('pemkab') || t.includes('bupati') || t.includes('pemerintah')) return 'Pemerintahan';
    if (s.includes('umkm') || t.includes('umkm') || t.includes('usaha')) return 'Ekonomi';
    if (t.includes('banjir') || t.includes('kebakaran') || t.includes('bencana')) return 'Bencana';
    if (s.includes('info') || s.includes('explore') || s.includes('hits')) return 'Info & Hiburan';
    return 'Lainnya';
}

// ========================
// MERGE All Sources
// ========================

export function mergeData(ytData, twData, igData) {
    // Collect all non-null sources
    const sources = [ytData, twData, igData].filter(Boolean);
    if (sources.length === 0) return null;
    if (sources.length === 1) return sources[0];

    // Merge sentiment
    const sentimentDist = { positif: 0, negatif: 0, netral: 0 };
    sources.forEach(s => {
        sentimentDist.positif += s.sentimentDist?.positif || 0;
        sentimentDist.negatif += s.sentimentDist?.negatif || 0;
        sentimentDist.netral += s.sentimentDist?.netral || 0;
    });

    // Merge category maps
    const categoryMap = {};
    sources.forEach(s => {
        Object.entries(s.categoryMap || {}).forEach(([cat, data]) => {
            if (!categoryMap[cat]) categoryMap[cat] = { positif: 0, negatif: 0, netral: 0, total: 0, count: 0 };
            categoryMap[cat].positif += data.positif;
            categoryMap[cat].negatif += data.negatif;
            categoryMap[cat].netral += data.netral;
            categoryMap[cat].total += data.total;
            categoryMap[cat].count += data.count;
        });
    });

    // Merge wordclouds
    const wordMap = {};
    sources.forEach(s => {
        (s.wordcloudData || []).forEach(w => {
            wordMap[w.text] = (wordMap[w.text] || 0) + w.value;
        });
    });
    const wordcloudData = Object.entries(wordMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 40)
        .map(([text, value]) => ({ text, value }));

    // Merge trends
    const trendMap = {};
    sources.forEach(s => {
        (s.weeklyTrend || []).forEach(t => {
            if (!trendMap[t.week]) trendMap[t.week] = { week: t.week, positif: 0, negatif: 0, netral: 0 };
            trendMap[t.week].positif += t.positif;
            trendMap[t.week].negatif += t.negatif;
            trendMap[t.week].netral += t.netral;
        });
    });
    const weeklyTrend = Object.values(trendMap).map(m => ({
        ...m,
        ikpScore: Math.round((m.positif / Math.max(m.positif + m.negatif + m.netral, 1)) * 100),
    }));

    // Merge posts + comments
    const posts = sources.flatMap(s => s.posts || []);
    const comments = sources.flatMap(s => s.comments || []);

    // Merge topics
    const topicMap = {};
    sources.forEach(s => {
        (s.topicData || []).forEach(t => {
            if (!topicMap[t.topic]) topicMap[t.topic] = { topic: t.topic, count: 0 };
            topicMap[t.topic].count += t.count;
        });
    });
    const topicData = Object.values(topicMap)
        .sort((a, b) => b.count - a.count)
        .map(t => {
            const catData = categoryMap[t.topic];
            return {
                ...t,
                trend: catData ? (catData.positif > catData.negatif ? 'up' : catData.negatif > catData.positif ? 'down' : 'stable') : 'stable',
                sentiment: catData ? (catData.positif > catData.negatif ? 'positif' : catData.negatif > catData.positif ? 'negatif' : 'mixed') : 'mixed',
                percentage: 0,
            };
        });
    const totalTopicCount = topicData.reduce((s, t) => s + t.count, 0);
    topicData.forEach(t => { t.percentage = Math.round(t.count / totalTopicCount * 100); });

    // IKP scores
    const total = sentimentDist.positif + sentimentDist.negatif + sentimentDist.netral;
    const positifRatio = total > 0 ? sentimentDist.positif / total * 100 : 50;
    const negatifRatio = total > 0 ? sentimentDist.negatif / total * 100 : 0;
    const totalEngagement = sources.reduce((s, d) => s + (d.totalData?.totalViews || 0) + (d.totalData?.totalLikes || 0), 0);

    const ikpComponents = {
        keterjangkauan: {
            label: "Keterjangkauan Informasi",
            score: Math.min(100, Math.round(Math.log10(Math.max(totalEngagement, 1)) * 15)),
            maxScore: 100,
            description: "Seberapa luas informasi menjangkau masyarakat",
        },
        respons: {
            label: "Respons Publik",
            score: Math.round(Math.min(100, positifRatio * 1.3)),
            maxScore: 100,
            description: "Kualitas feedback dan partisipasi masyarakat",
        },
        kejelasan: {
            label: "Kejelasan Informasi",
            score: Math.round(Math.max(30, Math.min(100, 70 + (positifRatio - 40) * 0.5))),
            maxScore: 100,
            description: "Tingkat kejelasan dan pemahaman konten",
        },
        isuPublik: {
            label: "Penanganan Isu Publik",
            score: Math.round(Math.max(30, 100 - negatifRatio * 2)),
            maxScore: 100,
            description: "Respon terhadap isu yang berkembang di masyarakat",
        }
    };

    const recommendations = generateRecommendations(sentimentDist, topicData, ytData?.videos || []);

    // Build source list
    const sourceList = [];
    if (ytData) sourceList.push('YouTube');
    if (twData) sourceList.push('Twitter/X');
    if (igData) sourceList.push('Instagram');

    return {
        posts,
        comments,
        videos: ytData?.videos || [],
        twitterData: twData,
        instagramData: igData,
        sentimentDist,
        categoryMap,
        wordcloudData,
        weeklyTrend,
        topicData,
        ikpComponents,
        recommendations,
        totalData: {
            totalVideos: ytData?.totalData?.totalVideos || 0,
            totalComments: sources.reduce((s, d) => s + (d.totalData?.totalComments || d.totalData?.totalItems || 0), 0),
            totalViews: sources.reduce((s, d) => s + (d.totalData?.totalViews || 0), 0),
            totalLikes: sources.reduce((s, d) => s + (d.totalData?.totalLikes || 0), 0),
            totalTweets: twData?.totalData?.totalTweets || 0,
            totalReplies: twData?.totalData?.totalReplies || 0,
            totalIGPosts: igData?.totalData?.totalPosts || 0,
            totalIGComments: igData?.totalData?.totalComments || 0,
            sources: sourceList,
        },
    };
}

