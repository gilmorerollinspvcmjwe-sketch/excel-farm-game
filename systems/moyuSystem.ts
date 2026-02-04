
import { GameState, WorkerData, SocialState, MoyuPost, PostIntent, TrendingTopic, AIProvider, MoyuComment, PostType } from '../types';
import { generateMoyuPost, generateTrendingTitle, generateMoyuComment } from '../services/socialAIService';

// --- TRIGGER LOGIC ---

const calculateIntentScores = (worker: WorkerData, state: GameState): Record<PostIntent, number> => {
    const scores: Record<PostIntent, number> = {
        VENT: 10, // Base grudge
        FLEX: 0,
        CONNECT: 0,
        SEEK: 0,
        OBSERVE: 0,
        REVEAL: 0
    };

    // 1. VENT (Negative Status)
    if (worker.mood < 60) scores.VENT += (60 - worker.mood); // Easier to complain
    if (worker.health < 80) scores.VENT += (80 - worker.health) * 0.5;
    if (worker.status === 'UNPAID') scores.VENT += 50;
    if (worker.starvationDays > 0) scores.VENT += 30;
    if (worker.personality === 'REBEL' || worker.personality === 'SLACKER') scores.VENT += 20;

    // 2. FLEX (Positive Status / Achievements)
    if (worker.mood > 80) scores.FLEX += (worker.mood - 80) * 2;
    if (worker.rpg.level >= 5) scores.FLEX += worker.rpg.level * 2;
    if (worker.rarity === 'SSR' || worker.rarity === 'UR') scores.FLEX += 30;
    if (worker.personality === 'GRINDER' || worker.personality === 'VISIONARY') scores.FLEX += 20;

    // 3. CONNECT (Social)
    scores.CONNECT += 20; // Increased Base desire
    if (worker.personality === 'EXTROVERT') scores.CONNECT += 40;
    if (worker.narrative && Object.keys(worker.narrative.relationships).length > 1) scores.CONNECT += 20;

    // 4. SEEK (Need Help)
    if (worker.health < 40) scores.SEEK += 40;
    if (worker.satiety < 10) scores.SEEK += 30;

    // 5. OBSERVE (Neutral/News)
    scores.OBSERVE += 20; // Increased Base
    if (worker.personality === 'GEEK') scores.OBSERVE += 20;

    // 6. REVEAL (Secrets)
    if (worker.profile?.bio?.secrets && worker.profile.bio.secrets.length > 0) scores.REVEAL += 10;

    return scores;
};

export const checkPostTrigger = (worker: WorkerData, state: GameState): PostIntent | null => {
    // 1. No Global Probability Check - We force posting in the main loop now
    
    const scores = calculateIntentScores(worker, state);
    
    // Find highest score
    let maxScore = 0;
    let bestIntent: PostIntent | null = null;

    (Object.keys(scores) as PostIntent[]).forEach(intent => {
        // Add randomness so behavior varies
        const finalScore = scores[intent] + Math.random() * 20;
        if (finalScore > maxScore) {
            maxScore = finalScore;
            bestIntent = intent;
        }
    });

    return bestIntent;
};

// --- ACTION CREATORS ---

export const createPost = async (
    worker: WorkerData, 
    state: GameState, 
    intent: PostIntent, 
    aiProvider: AIProvider,
    forcedType?: PostType // Support forcing a type (Mandatory now)
): Promise<MoyuPost> => {
    
    // Call AI Service with Recent Context (Top 3 posts)
    const recentPosts = state.social.posts.slice(0, 3);
    const { title, content, type, tags, payload, isAnonymous } = await generateMoyuPost(worker, state, intent, recentPosts, aiProvider, forcedType);

    const post: MoyuPost = {
        id: `post-${Date.now()}-${Math.floor(Math.random()*1000)}`,
        authorId: worker.id,
        authorName: isAnonymous ? "某同事" : worker.name,
        authorTitle: isAnonymous ? "匿名用户" : `${worker.rpg.jobId} Lv.${worker.rpg.level}`,
        avatarRef: worker.avatarRef,
        type: forcedType || type, // Use forced type if provided, else AI choice
        intent,
        title,
        content,
        payload: payload || {}, 
        isAnonymous,
        likes: 0,
        views: Math.floor(Math.random() * 100),
        comments: [],
        timestamp: state.day,
        tags,
        sentiment: 'NEUTRAL',
        hasTriggeredHerd: false // Init
    };

    // Sanitize Payload Logic - Only set defaults if structure is completely missing
    if (post.type === 'VOTE') {
        if (!post.payload.options || post.payload.options.length < 2) {
             // Fallback only if AI fails completely
             post.payload.options = ["赞成", "反对"];
        }
        post.payload.voteCounts = new Array(post.payload.options.length).fill(0);
    }

    if (post.type === 'GROUP_BUY') {
        // Use AI generated item, default to generic if missing, NO MORE MILK TEA
        if (!post.payload.targetItem) post.payload.targetItem = "神秘物资";
        if (!post.payload.cost) post.payload.cost = 10;
        
        // Enforce 2-6 participants as requested, if AI didn't set reasonable bounds or omitted it
        if (!post.payload.maxParticipants || post.payload.maxParticipants < 2 || post.payload.maxParticipants > 6) {
             post.payload.maxParticipants = Math.floor(Math.random() * 5) + 2; // Random 2 to 6
        }
        post.payload.currentParticipants = 1;
        post.payload.minParticipants = 2;
    }

    if (post.type === 'HELP') {
        if (!post.payload.reward) post.payload.reward = 50;
        // Do not force "Jianghu Jiuji", rely on AI content
    }

    return post;
};

// --- COMMENT GENERATION & HERD BEHAVIOR ---

const HERD_RESPONSES = [
    "支持大佬！",
    "大佬说得对！",
    "排面！",
    "+1",
    "顶！",
    "前排围观",
    "不明觉厉",
    "太强了...",
    "这就是强者的世界吗",
    "学到了"
];

const FALLBACK_COMMENTS = [
    "哈哈哈哈", "雀食", "确实", "不懂帮顶", "路过", "摸鱼中...", "老板在看吗？", "666", "笑死", "真实", "emo了"
];

const processInteractions = async (
    state: GameState, 
    potentialPosters: WorkerData[], 
    posts: MoyuPost[],
    aiProvider: AIProvider
): Promise<MoyuPost[]> => {
    if (posts.length === 0) return posts;
    let updatedPosts = [...posts];
    
    // 1. Process New Posts specifically for HERD BEHAVIOR (SSR/UR)
    const recentSlice = updatedPosts.slice(0, 5);
    
    for (let i = 0; i < recentSlice.length; i++) {
        const post = recentSlice[i];
        
        // Skip if already processed or anonymous
        if (post.hasTriggeredHerd || post.isAnonymous) continue;

        // Find author
        const author = state.workers.find(w => w.id === post.authorId);
        if (!author) continue;

        // Check for HERD TRIGGER (SSR or UR)
        if (author.rarity === 'SSR' || author.rarity === 'UR') {
            const herdSize = Math.floor(Math.random() * 8) + 3; // 3 to 10 followers
            const followers = state.workers
                .filter(w => w.id !== post.authorId)
                .sort(() => 0.5 - Math.random())
                .slice(0, herdSize);
            
            const herdComments: MoyuComment[] = followers.map(f => ({
                id: `cmt-herd-${Date.now()}-${f.id}`,
                authorId: f.id,
                authorName: f.name,
                content: HERD_RESPONSES[Math.floor(Math.random() * HERD_RESPONSES.length)],
                timestamp: state.day,
                likes: Math.floor(Math.random() * 5),
                replies: []
            }));

            // Boost likes for SSR/UR posts
            const extraLikes = Math.floor(Math.random() * 20) + 10;

            updatedPosts[i] = {
                ...post,
                comments: [...herdComments, ...post.comments],
                likes: post.likes + extraLikes,
                views: post.views + (herdSize * 10),
                hasTriggeredHerd: true // Mark as processed
            };
        }
    }

    // 2. Standard Interaction (Lurkers on random posts)
    // Filter out people who just posted so they don't comment on their own stuff immediately
    const lurkers = state.workers.filter(w => !potentialPosters.find(p => p.id === w.id));
    if (lurkers.length === 0) return updatedPosts;

    // INCREASE LURKER COUNT: 5 active lurkers per turn
    const activeLurkers = lurkers.sort(() => 0.5 - Math.random()).slice(0, 5);

    for (const worker of activeLurkers) {
        // Pick a random recent post
        const targetPostIdx = Math.floor(Math.random() * Math.min(10, updatedPosts.length));
        const targetPost = updatedPosts[targetPostIdx];

        if (!targetPost || targetPost.authorId === worker.id) continue;

        const roll = Math.random();
        
        // 40% Chance to Comment
        if (roll < 0.4) {
            let text = "";
            try {
                // Try AI Generation
                text = await generateMoyuComment(worker, targetPost, aiProvider);
            } catch (e) { 
                // Fallback if AI fails/times out
                console.warn("Comment gen failed, using fallback"); 
            }
            
            if (!text) {
                text = FALLBACK_COMMENTS[Math.floor(Math.random() * FALLBACK_COMMENTS.length)];
            }

            const comment: MoyuComment = {
                id: `cmt-${Date.now()}-${Math.random()}`,
                authorId: worker.id,
                authorName: worker.name,
                content: text,
                timestamp: state.day,
                likes: 0,
                replies: []
            };
            
            updatedPosts[targetPostIdx] = {
                ...targetPost,
                comments: [comment, ...targetPost.comments],
                views: targetPost.views + 10
            };
        } 
        // 50% Chance to Like (Cumulative with comment chance logic structure means this runs if comment didn't happen? No, else if)
        // Let's make it independent or separate rolls. Here it's 0.4 comment, 0.4-0.9 Like.
        else if (roll < 0.9) {
            updatedPosts[targetPostIdx] = {
                ...targetPost,
                likes: targetPost.likes + 1,
                views: targetPost.views + 5
            };
        }
    }

    return updatedPosts;
};

// --- CORE GENERATION PROCESS ---

const getRandomPostType = (): PostType => {
    const r = Math.random();
    // Updated Probability: 4, 1, 1, 1, 1, 2 (Total 10)
    if (r < 0.40) return 'TWEET';      // 40%
    if (r < 0.50) return 'GOSSIP';     // 10%
    if (r < 0.60) return 'GROUP_BUY';  // 10%
    if (r < 0.70) return 'VOTE';       // 10%
    if (r < 0.80) return 'HELP';       // 10%
    return 'ARTICLE';                  // 20%
};

export const processDailySocial = async (state: GameState, aiProvider: AIProvider): Promise<SocialState> => {
    const { workers, social } = state;
    
    // 1. Candidate Selection
    // FORCE select 5 distinct workers (or fewer if not enough)
    const activeWorkers = workers.filter(w => w.status !== 'HOSPITALIZED' && w.status !== 'UNPAID');
    const posters = activeWorkers.sort(() => 0.5 - Math.random()).slice(0, 5);

    const newPosts: MoyuPost[] = [];

    // 2. Force Generate Posts
    for (const worker of posters) {
        // Still calculate intent to guide the tone (Vent vs Flex)
        // But force the outcome to happen
        const intent = checkPostTrigger(worker, state) || 'CONNECT';
        
        // Programmatically distribute types for variety
        const forcedType = getRandomPostType();
        
        try {
            const post = await createPost(worker, state, intent, aiProvider, forcedType);
            newPosts.push(post);
        } catch (e) {
            console.error("Failed to create post", e);
        }
    }

    // 3. Merge Posts & Process Interactions
    // Note: processInteractions takes `potentialPosters` to exclude them from lurking immediately.
    let allPosts = [...newPosts, ...social.posts].slice(0, 200); 
    allPosts = await processInteractions(state, posters, allPosts, aiProvider);

    const newUnread = social.unreadCount + newPosts.length;
    let newTrending = [...social.trending];
    
    // 4. Update Trending (Heat Algorithm)
    const trendingCandidates = allPosts
        .map(p => ({ 
            ...p, 
            heat: p.views + (p.likes * 10) + (p.comments.length * 20) 
        }))
        .sort((a, b) => b.heat - a.heat)
        .slice(0, 3);

    if (newPosts.length > 0 && Math.random() < 0.6) {
        try {
            const title = await generateTrendingTitle(
                trendingCandidates.map(p => ({ content: p.content, tags: p.tags })), 
                aiProvider
            );
            
            const newTopic: TrendingTopic = {
                rank: 1,
                keyword: title,
                heat: trendingCandidates[0]?.heat || 1000,
                trend: 'NEW'
            };
            
            newTrending = [newTopic, ...newTrending.map(t => ({...t, rank: t.rank + 1, trend: 'DOWN' as const}))].slice(0, 4);
        } catch (e) {
            console.warn("Failed to generate trending title", e);
        }
    }

    return {
        ...social,
        posts: allPosts,
        trending: newTrending,
        unreadCount: newUnread,
        lastUpdateDay: state.day,
        followingIds: social.followingIds || [] 
    };
};

// --- INTERACTION ---

export const likePost = (social: SocialState, postId: string): SocialState => {
    const posts = social.posts.map(p => {
        if (p.id === postId) {
            // Toggle like
            const liked = p.likedByPlayer;
            return { 
                ...p, 
                likes: Math.max(0, p.likes + (liked ? -1 : 1)),
                likedByPlayer: !liked
            };
        }
        return p;
    });
    return { ...social, posts };
};

export const addPlayerComment = (social: SocialState, postId: string, content: string, playerName: string): SocialState => {
    const posts = social.posts.map(p => {
        if (p.id === postId) {
            const comment: MoyuComment = {
                id: `cmt-pl-${Date.now()}`,
                authorName: playerName,
                content: content,
                isPlayer: true,
                timestamp: Date.now(),
                likes: 0,
                replies: []
            };
            return { 
                ...p, 
                comments: [comment, ...p.comments],
                views: p.views + 20 
            };
        }
        return p;
    });
    return { ...social, posts };
};

export const replyToComment = (social: SocialState, postId: string, commentId: string, content: string, playerName: string): SocialState => {
    const posts = social.posts.map(p => {
        if (p.id === postId) {
            const newComments = p.comments.map(c => {
                if (c.id === commentId) {
                    const reply: MoyuComment = {
                        id: `reply-pl-${Date.now()}`,
                        authorName: playerName,
                        content: content,
                        isPlayer: true,
                        timestamp: Date.now(),
                        likes: 0
                    };
                    return { ...c, replies: [...(c.replies || []), reply] };
                }
                return c;
            });
            return { ...p, comments: newComments };
        }
        return p;
    });
    return { ...social, posts };
};

export const likeComment = (social: SocialState, postId: string, commentId: string): SocialState => {
    const posts = social.posts.map(p => {
        if (p.id === postId) {
            const newComments = p.comments.map(c => {
                if (c.id === commentId) {
                    return { ...c, likes: c.likes + 1 };
                }
                return c;
            });
            return { ...p, comments: newComments };
        }
        return p;
    });
    return { ...social, posts };
};

export const castVote = (social: SocialState, postId: string, optionIndex: number): SocialState => {
    const posts = social.posts.map(p => {
        if (p.id === postId && p.type === 'VOTE' && p.payload && p.payload.voteCounts) {
            if (p.payload.userVotedIndex !== undefined) return p; // Already voted

            const newCounts = [...p.payload.voteCounts];
            if (newCounts[optionIndex] !== undefined) {
                newCounts[optionIndex]++;
            }
            return {
                ...p,
                payload: {
                    ...p.payload,
                    voteCounts: newCounts,
                    userVotedIndex: optionIndex
                }
            };
        }
        return p;
    });
    return { ...social, posts };
};

export const joinGroupBuy = (social: SocialState, postId: string): SocialState => {
    const posts = social.posts.map(p => {
        if (p.id === postId && p.type === 'GROUP_BUY' && p.payload) {
            if (p.payload.hasJoined) return p; // Already joined
            if ((p.payload.currentParticipants || 0) >= (p.payload.maxParticipants || 10)) return p; // Full

            return {
                ...p,
                payload: {
                    ...p.payload,
                    currentParticipants: (p.payload.currentParticipants || 0) + 1,
                    hasJoined: true
                }
            };
        }
        return p;
    });
    return { ...social, posts };
};


export const toggleFollowWorker = (social: SocialState, workerId: string): SocialState => {
    const current = social.followingIds || [];
    const isFollowing = current.includes(workerId);
    let newFollowing: string[] = [];
    
    if (isFollowing) {
        newFollowing = current.filter(id => id !== workerId);
    } else {
        newFollowing = [...current, workerId];
    }
    
    return { ...social, followingIds: newFollowing };
};

export const createPlayerPost = (social: SocialState, content: string, playerName: string, type: PostType = 'TWEET', avatarRef: number = 0): SocialState => {
    const newPost: MoyuPost = {
        id: `post-pl-${Date.now()}`,
        authorId: 'PLAYER',
        authorName: playerName,
        authorTitle: 'CEO / 农场主',
        avatarRef: avatarRef,
        type: type, // Now dynamic
        intent: 'OBSERVE',
        content: content,
        likes: 0,
        views: 0,
        comments: [],
        timestamp: Date.now(), 
        tags: ['#老板发言'],
        sentiment: 'NEUTRAL',
        isAnonymous: type === 'GOSSIP', // Anonymous if gossip
        hasTriggeredHerd: false
    };

    return {
        ...social,
        posts: [newPost, ...social.posts]
    };
};

export const readAllPosts = (social: SocialState): SocialState => {
    return { ...social, unreadCount: 0 };
};
