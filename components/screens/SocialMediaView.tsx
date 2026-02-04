
import React, { useState, useEffect } from 'react';
import { SocialState, MoyuPost, PostType, MoyuComment, WorkerData } from '../../types';
import { Heart, MessageCircle, TrendingUp, User, Send, Hash, Share2, MoreHorizontal, MessageSquare, BarChart2, Coffee, Hand, Eye, FileText, ChevronDown, ChevronUp, Lock, Plus, Check, Zap, AlertTriangle, CornerDownRight, Megaphone, PenTool, XCircle } from 'lucide-react';
import { Avatar } from '../ui/Avatar';

interface SocialMediaViewProps {
    social: SocialState;
    workers?: WorkerData[]; 
    onLikePost: (postId: string) => void;
    onReadPosts: () => void;
    onCommentPost: (postId: string, content: string, alias: string) => void;
    onToggleFollow?: (workerId: string) => void;
    onPlayerPost?: (content: string, alias: string, type: PostType) => void;
    onVote?: (postId: string, optionIdx: number) => void;
    onJoinGroupBuy?: (postId: string) => void;
    onReplyComment?: (postId: string, commentId: string, content: string, alias: string) => void;
    onLikeComment?: (postId: string, commentId: string) => void;
}

// Sub-Component: Article Modal/Expand
const ArticleViewer: React.FC<{ post: MoyuPost, onClose: () => void }> = ({ post, onClose }) => {
    return (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
            <div className="bg-white w-full max-w-2xl max-h-[80vh] rounded-xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95">
                <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                    <div className="flex items-center gap-3">
                        <Avatar size={32} className="bg-gray-200" url={post.isAnonymous ? undefined : `https://xskonglfdjygjopypipe.supabase.co/storage/v1/object/public/Excel/${post.avatarRef}.jpg`}/>
                        <div>
                            <div className="font-bold text-sm text-gray-800">{post.isAnonymous ? "匿名用户" : post.authorName}</div>
                            <div className="text-xs text-gray-500">发布了长文</div>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full"><ChevronDown/></button>
                </div>
                <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                    <h1 className="text-2xl font-bold text-gray-900 mb-4 font-serif-sc">{post.title || "无题"}</h1>
                    <div className="text-gray-700 leading-loose whitespace-pre-wrap font-serif-sc text-lg">
                        {post.content}
                    </div>
                    {/* Tags in Article */}
                    {post.tags && post.tags.length > 0 && (
                        <div className="mt-6 flex flex-wrap gap-2">
                            {post.tags.map((t, i) => (
                                <span key={i} className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-full">
                                    {t}
                                </span>
                            ))}
                        </div>
                    )}
                </div>
                <div className="p-4 border-t border-gray-100 bg-gray-50 text-right text-xs text-gray-400">
                    阅读量 {post.views} · {post.comments.length} 评论
                </div>
            </div>
        </div>
    );
};

export const SocialMediaView: React.FC<SocialMediaViewProps> = ({ 
    social, workers = [], onLikePost, onReadPosts, onCommentPost, onToggleFollow, onPlayerPost,
    onVote, onJoinGroupBuy, onReplyComment, onLikeComment
}) => {
    const [playerAlias, setPlayerAlias] = useState("神秘老板");
    const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
    // Store reply targets: key = commentId, value = draft content
    const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
    const [activeReplyId, setActiveReplyId] = useState<string | null>(null);

    const [visibleCount, setVisibleCount] = useState(20);
    const [postDraft, setPostDraft] = useState("");
    const [postType, setPostType] = useState<PostType>('TWEET');
    const [readingArticle, setReadingArticle] = useState<MoyuPost | null>(null);
    
    // NEW: Filter State
    const [filterAuthorId, setFilterAuthorId] = useState<string | null>(null);

    // Following List Logic
    const followingIds = social.followingIds || [];
    const followingWorkers = workers.filter(w => followingIds.includes(w.id));
    const suggestedWorkers = workers.filter(w => !followingIds.includes(w.id)).slice(0, 5); // Show top 5 suggestions

    useEffect(() => {
        if (social.unreadCount > 0) {
            onReadPosts();
        }
    }, [social.unreadCount]);

    const submitComment = (postId: string) => {
        const content = commentDrafts[postId];
        if (content && content.trim()) {
            onCommentPost(postId, content.trim(), playerAlias);
            setCommentDrafts(prev => ({ ...prev, [postId]: "" }));
        }
    };

    const submitReply = (postId: string, commentId: string) => {
        const content = replyDrafts[commentId];
        if (content && content.trim() && onReplyComment) {
            onReplyComment(postId, commentId, content.trim(), playerAlias);
            setReplyDrafts(prev => ({ ...prev, [commentId]: "" }));
            setActiveReplyId(null);
        }
    };

    const handlePublish = () => {
        if (postDraft.trim() && onPlayerPost) {
            onPlayerPost(postDraft.trim(), playerAlias, postType);
            setPostDraft("");
            setPostType('TWEET'); // Reset
        }
    };

    const renderPostContent = (post: MoyuPost) => {
        switch (post.type) {
            case 'ARTICLE':
                return (
                    <div className="mt-2 bg-white border border-gray-200 rounded-lg p-3 hover:shadow-sm transition-shadow cursor-pointer group" onClick={() => setReadingArticle(post)}>
                        <div className="flex items-start justify-between">
                            <h4 className="font-bold text-base text-gray-900 line-clamp-1 group-hover:text-blue-700">{post.title || "点击查看长文"}</h4>
                            <ChevronRight size={16} className="text-gray-400 group-hover:text-blue-500"/>
                        </div>
                        <div className="text-gray-500 text-xs mt-2 line-clamp-2 font-serif-sc">
                            {post.content}
                        </div>
                        <div className="mt-2 flex items-center gap-1 text-blue-600 text-[10px] font-bold">
                            <FileText size={10}/> 阅读全文
                        </div>
                    </div>
                );
            case 'VOTE':
                const options = post.payload?.options || ["赞成", "反对"];
                const votes = post.payload?.voteCounts || new Array(options.length).fill(0);
                const totalVotes = votes.reduce((a, b) => a + b, 0) || 1; // avoid div by zero
                const userChoice = post.payload?.userVotedIndex;
                const hasVoted = userChoice !== undefined;
                
                return (
                    <div className="mt-2 space-y-2">
                        <div className="text-gray-800 text-sm mb-2">{post.content}</div>
                        {options.map((opt: string, idx: number) => {
                            const count = votes[idx] || 0;
                            const pct = Math.round((count / totalVotes) * 100);
                            const isSelected = userChoice === idx;
                            
                            return (
                                <button
                                    key={idx}
                                    onClick={() => !hasVoted && onVote && onVote(post.id, idx)}
                                    disabled={hasVoted}
                                    className={`relative w-full text-left p-2 rounded-lg border overflow-hidden transition-all ${
                                        isSelected 
                                            ? 'border-blue-500 ring-1 ring-blue-500' 
                                            : (hasVoted ? 'border-gray-200 bg-gray-50 opacity-80' : 'border-gray-300 hover:bg-gray-50')
                                    }`}
                                >
                                    {/* Progress Bar background */}
                                    <div className={`absolute left-0 top-0 bottom-0 transition-all duration-1000 ${isSelected ? 'bg-blue-100' : 'bg-gray-100'}`} style={{width: `${pct}%`, zIndex: 0}}></div>
                                    
                                    <div className="relative flex justify-between items-center z-10 text-xs">
                                        <span className={`font-bold ${isSelected ? 'text-blue-800' : 'text-gray-700'}`}>{opt}</span>
                                        <span className="text-gray-500 font-mono">{count} 票 ({pct}%)</span>
                                    </div>
                                </button>
                            );
                        })}
                        <div className="text-[10px] text-gray-400 mt-1 flex items-center gap-1"><BarChart2 size={10}/> {totalVotes} 人已投票</div>
                    </div>
                );
            case 'GROUP_BUY':
                const cost = post.payload?.cost || 10;
                const joined = post.payload?.hasJoined;
                const current = post.payload?.currentParticipants || 1;
                const max = post.payload?.maxParticipants || 10;
                const progress = Math.min(100, (current / max) * 100);

                return (
                    <div className="mt-2 bg-orange-50 border border-orange-100 rounded-xl p-3 relative overflow-hidden">
                        {/* Background Deco */}
                        <div className="absolute -right-4 -bottom-4 opacity-10 text-orange-500"><Coffee size={64}/></div>
                        
                        <div className="flex justify-between items-start mb-3 relative z-10">
                            <div>
                                <div className="text-xs font-bold text-orange-800 uppercase mb-1 flex items-center gap-1"><Zap size={12}/> 拼单车队</div>
                                <div className="text-sm font-bold text-gray-800">{post.content}</div>
                                <div className="text-[10px] text-gray-500 mt-1">目标: {post.payload?.targetItem || "物资"}</div>
                            </div>
                            <div className="text-xl font-mono font-bold text-orange-600 bg-white/50 px-2 rounded">-${cost}</div>
                        </div>
                        
                        <div className="relative z-10">
                            <div className="flex justify-between text-[10px] text-orange-800 mb-1 font-bold">
                                <span>当前进度</span>
                                <span>{current}/{max}</span>
                            </div>
                            <div className="w-full h-3 bg-orange-200/50 rounded-full overflow-hidden mb-3 border border-orange-200">
                                <div className="h-full bg-gradient-to-r from-orange-400 to-red-500 transition-all duration-500" style={{width: `${progress}%`}}></div>
                            </div>
                            
                            <button 
                                onClick={() => onJoinGroupBuy && onJoinGroupBuy(post.id)}
                                disabled={joined || current >= max}
                                className={`w-full py-2 rounded-lg text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1 ${
                                    joined 
                                        ? 'bg-green-500 text-white cursor-default' 
                                        : (current >= max ? 'bg-gray-300 text-gray-500 cursor-not-allowed' : 'bg-orange-500 text-white hover:bg-orange-600')
                                }`}
                            >
                                {joined ? <Check size={12}/> : <Plus size={12}/>}
                                {joined ? "已上车" : (current >= max ? "车已满" : "立即上车 +1")}
                            </button>
                        </div>
                    </div>
                );
            case 'HELP':
                const reward = post.payload?.reward || 0;
                return (
                    <div className="mt-2 bg-red-50/50 border-l-4 border-red-500 rounded-r-xl p-4 shadow-sm relative group overflow-hidden">
                        <div className="absolute right-2 top-2 opacity-10 group-hover:opacity-20 transition-opacity text-red-500"><AlertTriangle size={48}/></div>
                        <div className="flex justify-between items-start mb-2 relative z-10">
                            <div className="text-xs font-black text-red-500 uppercase tracking-wider flex items-center gap-1"><Hand size={12}/> 紧急求助</div>
                            {reward > 0 && <div className="bg-white border border-red-100 px-2 py-1 rounded text-red-600 font-bold text-xs shadow-sm flex flex-col items-center leading-none">
                                <span className="text-[8px] text-gray-400 uppercase">悬赏</span>
                                ${reward}
                            </div>}
                        </div>
                        <div className="text-sm text-gray-800 font-medium leading-relaxed relative z-10">{post.content}</div>
                    </div>
                );
            case 'GOSSIP':
                return (
                    <div className="mt-2 text-gray-300 bg-gray-900 p-4 rounded-lg shadow-inner font-serif-sc tracking-wide relative overflow-hidden border border-gray-700">
                        <div className="absolute -right-4 -top-4 text-gray-800 opacity-20"><Lock size={64}/></div>
                        <div className="relative z-10 flex gap-2">
                             <span className="text-2xl leading-none opacity-50">"</span>
                             <span className="text-sm italic">{post.content}</span>
                             <span className="text-2xl leading-none opacity-50 self-end">"</span>
                        </div>
                    </div>
                );
            case 'ANNOUNCEMENT':
                return (
                    <div className="mt-2 bg-yellow-50 border border-yellow-200 p-3 rounded-xl border-l-4 border-l-yellow-500">
                        <div className="text-xs font-bold text-yellow-700 uppercase mb-1 flex items-center gap-1">📣 公司公告</div>
                        <div className="text-sm font-bold text-gray-800">{post.content}</div>
                    </div>
                );
            default:
                return <div className="text-gray-800 text-sm leading-relaxed whitespace-pre-wrap mb-2 mt-1">{post.content}</div>;
        }
    };

    // Filter Logic
    const displayedPosts = filterAuthorId 
        ? social.posts.filter(p => p.authorId === filterAuthorId) 
        : social.posts;

    // Helper: Chevron icon import conflict fix
    const ChevronRight = (props: any) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="m9 18 6-6-6-6"/></svg>;

    return (
        <div className="flex h-full bg-[#f0f2f5] font-sans text-gray-900 overflow-hidden">
            {readingArticle && <ArticleViewer post={readingArticle} onClose={() => setReadingArticle(null)} />}
            
            {/* LEFT SIDEBAR: Trends & Profile */}
            <div className="w-80 flex-shrink-0 flex flex-col p-4 gap-4 overflow-y-auto custom-scrollbar border-r border-gray-200 bg-white">
                
                {/* Profile Card */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-inner">
                            {playerAlias[0]}
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="text-xs text-gray-500 uppercase font-bold tracking-wider mb-1">当前身份</div>
                            <input 
                                type="text" 
                                value={playerAlias}
                                onChange={(e) => setPlayerAlias(e.target.value)}
                                className="w-full font-bold text-gray-800 border-b border-dashed border-gray-300 focus:border-indigo-500 outline-none bg-transparent"
                                maxLength={10}
                            />
                        </div>
                    </div>
                    <div className="flex justify-around text-center pt-3 border-t border-gray-100">
                        <div>
                            <div className="text-lg font-bold text-gray-800">{social.followingIds?.length || 0}</div>
                            <div className="text-xs text-gray-400">关注</div>
                        </div>
                        <div>
                            <div className="text-lg font-bold text-gray-800">999+</div>
                            <div className="text-xs text-gray-400">粉丝</div>
                        </div>
                        <div>
                            <div className="text-lg font-bold text-gray-800">{social.posts.filter(p => p.comments.some(c => c.isPlayer)).length}</div>
                            <div className="text-xs text-gray-400">互动</div>
                        </div>
                    </div>
                </div>

                {/* Trending Topics (Aggregated via moyuSystem) */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                    <h3 className="font-black text-gray-800 text-sm mb-4 flex items-center gap-2">
                        <TrendingUp size={16} className="text-pink-500"/> 职场热搜榜
                    </h3>
                    <div className="space-y-3">
                        {social.trending.map((topic, idx) => (
                            <div key={idx} className="flex items-center justify-between group cursor-pointer">
                                <div className="flex items-center gap-3 overflow-hidden">
                                    <span className={`text-xs font-bold w-4 text-center ${idx < 3 ? 'text-orange-500' : 'text-gray-400'}`}>{idx + 1}</span>
                                    <span className="text-sm text-gray-700 font-medium truncate group-hover:text-blue-600 transition-colors">{topic.keyword}</span>
                                </div>
                                <span className="text-[10px] text-gray-400 font-mono">{topic.heat}</span>
                            </div>
                        ))}
                        {social.trending.length === 0 && <div className="text-gray-400 text-xs text-center py-4">暂无热搜</div>}
                    </div>
                </div>

                {/* System Notices */}
                <div className="bg-blue-50 rounded-xl p-4 border border-blue-100 text-xs text-blue-800 leading-relaxed">
                    <div className="font-bold mb-2 flex items-center gap-2"><Hash size={14}/> 摸鱼小贴士</div>
                    发布 [公司公告] 可以有效控制舆论，或者引起员工的集体吐槽。
                </div>
            </div>

            {/* CENTER: FEED */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
                <div className="max-w-2xl mx-auto space-y-6">
                    {/* FILTER BANNER */}
                    {filterAuthorId && (
                        <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3 flex justify-between items-center animate-in fade-in slide-in-from-top-2">
                            <div className="text-sm text-indigo-800 font-bold flex items-center gap-2">
                                <User size={16}/> 
                                正在查看 {workers.find(w => w.id === filterAuthorId)?.name || '员工'} 的动态
                            </div>
                            <button 
                                onClick={() => setFilterAuthorId(null)}
                                className="text-xs bg-white text-indigo-600 px-3 py-1 rounded border border-indigo-100 hover:bg-indigo-50 flex items-center gap-1 shadow-sm"
                            >
                                <XCircle size={12}/> 返回全部
                            </button>
                        </div>
                    )}

                    {/* Input Area (Only show when not filtering, or allow posting anyway) */}
                    {!filterAuthorId && (
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 flex flex-col gap-2">
                            <div className="flex gap-4 items-start">
                                <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold shrink-0">
                                    {playerAlias[0]}
                                </div>
                                <div className="flex-1">
                                    <textarea
                                        className="w-full resize-none text-sm outline-none placeholder:text-gray-400 min-h-[60px]"
                                        placeholder={postType === 'GOSSIP' ? "嘘...这里是匿名区..." : (postType === 'ANNOUNCEMENT' ? "请输入要发布的官方公告..." : "分享新鲜事...")}
                                        value={postDraft}
                                        onChange={(e) => setPostDraft(e.target.value)}
                                        maxLength={200}
                                    />
                                </div>
                            </div>
                            <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                                <div className="flex gap-1 text-gray-400">
                                    <button onClick={() => setPostType('TWEET')} className={`p-1.5 rounded-full hover:bg-gray-100 transition-colors ${postType === 'TWEET' ? 'text-blue-500 bg-blue-50' : ''}`} title="普通动态"><PenTool size={16}/></button>
                                    <button onClick={() => setPostType('GOSSIP')} className={`p-1.5 rounded-full hover:bg-gray-100 transition-colors ${postType === 'GOSSIP' ? 'text-purple-500 bg-purple-50' : ''}`} title="匿名爆料"><Lock size={16}/></button>
                                    <button onClick={() => setPostType('ANNOUNCEMENT')} className={`p-1.5 rounded-full hover:bg-gray-100 transition-colors ${postType === 'ANNOUNCEMENT' ? 'text-yellow-500 bg-yellow-50' : ''}`} title="官方公告"><Megaphone size={16}/></button>
                                </div>
                                <button 
                                    onClick={handlePublish}
                                    disabled={!postDraft.trim()}
                                    className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors disabled:opacity-50
                                        ${postType === 'ANNOUNCEMENT' ? 'bg-yellow-500 text-white hover:bg-yellow-600' : (postType === 'GOSSIP' ? 'bg-purple-600 text-white hover:bg-purple-700' : 'bg-blue-600 text-white hover:bg-blue-700')}
                                    `}
                                >
                                    发布
                                </button>
                            </div>
                        </div>
                    )}

                    {displayedPosts.length === 0 && (
                        <div className="text-center py-20 text-gray-400">
                            <MessageCircle size={48} className="mx-auto mb-4 opacity-20"/>
                            <p>暂时还没有动态...</p>
                        </div>
                    )}

                    {displayedPosts.slice(0, visibleCount).map(post => {
                        const avatarUrl = `https://xskonglfdjygjopypipe.supabase.co/storage/v1/object/public/Excel/${post.avatarRef}.jpg`;
                        const isGossip = post.type === 'GOSSIP';
                        const isFollowing = !post.isAnonymous && social.followingIds?.includes(post.authorId);
                        const isLiked = post.likedByPlayer;

                        return (
                            <div key={post.id} className={`rounded-xl shadow-sm border overflow-hidden animate-in fade-in slide-in-from-bottom-4 ${isGossip ? 'bg-gray-800 border-gray-700 text-gray-300' : (post.type === 'ANNOUNCEMENT' ? 'bg-yellow-50/30 border-yellow-200' : 'bg-white border-gray-200')}`}>
                                <div className="p-4">
                                    {/* Header */}
                                    <div className="flex justify-between items-start mb-2">
                                        <div className="flex gap-3">
                                            {isGossip ? (
                                                <div className="w-10 h-10 bg-gray-700 rounded-full flex items-center justify-center text-gray-500"><Lock size={16}/></div>
                                            ) : (
                                                <Avatar url={avatarUrl} size={40} className="rounded-full ring-2 ring-gray-50"/>
                                            )}
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <div className={`font-bold text-sm ${isGossip ? 'text-gray-200' : 'text-gray-900'}`}>{isGossip ? "匿名用户" : post.authorName}</div>
                                                    {!isGossip && post.authorId !== 'PLAYER' && onToggleFollow && (
                                                        <button 
                                                            onClick={() => onToggleFollow(post.authorId)}
                                                            className={`text-[10px] px-1.5 py-0.5 rounded border flex items-center gap-0.5 transition-colors ${isFollowing ? 'bg-gray-100 text-gray-500 border-gray-200' : 'bg-blue-50 text-blue-600 border-blue-200 hover:bg-blue-100'}`}
                                                        >
                                                            {isFollowing ? <Check size={8}/> : <Plus size={8}/>} {isFollowing ? '已关注' : '关注'}
                                                        </button>
                                                    )}
                                                </div>
                                                <div className={`text-xs flex items-center gap-2 ${isGossip ? 'text-gray-500' : 'text-gray-500'}`}>
                                                    <span>{post.authorTitle}</span>
                                                    <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                                                    <span>Day {post.timestamp}</span>
                                                </div>
                                            </div>
                                        </div>
                                        {/* Added View Count Here */}
                                        <div className="flex items-center gap-1 text-[10px] text-gray-400">
                                            <Eye size={12}/> {post.views}
                                        </div>
                                    </div>

                                    {/* Content Body */}
                                    <div className="pl-[52px]">
                                        {renderPostContent(post)}
                                        
                                        {/* Tags - Visually distinct chips */}
                                        {post.tags && post.tags.length > 0 && (
                                            <div className="flex gap-2 mb-3 flex-wrap mt-2">
                                                {post.tags.map((t, idx) => (
                                                    <span key={`${t}-${idx}`} className={`${isGossip ? 'text-gray-400 bg-gray-700' : 'text-blue-600 bg-blue-50'} text-[10px] font-bold px-2 py-0.5 rounded-full cursor-pointer hover:underline transition-colors`}>
                                                        {t}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    {/* Footer Actions */}
                                    <div className={`flex items-center gap-6 pl-[52px] pt-2 border-t text-xs ${isGossip ? 'border-gray-700 text-gray-500' : 'border-gray-50 text-gray-500'}`}>
                                        <button 
                                            onClick={() => onLikePost(post.id)}
                                            className={`flex items-center gap-1.5 transition-colors group ${isLiked ? 'text-pink-500' : 'hover:text-pink-500'}`}
                                        >
                                            <div className={`p-1.5 rounded-full group-hover:bg-pink-50 ${isLiked && !isGossip ? 'bg-pink-50' : ''}`}>
                                                <Heart size={16} className={isLiked ? "fill-pink-500" : ""}/>
                                            </div>
                                            <span>{post.likes || "赞"}</span>
                                        </button>
                                        
                                        <button className="flex items-center gap-1.5 hover:text-blue-500 transition-colors group">
                                            <div className={`p-1.5 rounded-full ${!isGossip ? 'group-hover:bg-blue-50' : ''}`}>
                                                <MessageSquare size={16}/>
                                            </div>
                                            <span>{post.comments.length || "评论"}</span>
                                        </button>

                                        <button className="flex items-center gap-1.5 hover:text-green-500 transition-colors group">
                                            <div className={`p-1.5 rounded-full ${!isGossip ? 'group-hover:bg-green-50' : ''}`}>
                                                <Share2 size={16}/>
                                            </div>
                                            <span>分享</span>
                                        </button>
                                    </div>
                                </div>

                                {/* Comments Section */}
                                <div className={`p-4 border-t pl-[68px] ${isGossip ? 'bg-gray-900 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                                    {post.comments.map(comment => (
                                        <div key={comment.id} className="mb-3 text-sm group">
                                            {/* Comment Body */}
                                            <div className="flex gap-2 items-start">
                                                <div className="flex-1">
                                                    <span className={`font-bold mr-2 ${comment.isPlayer ? 'text-indigo-600' : (isGossip ? 'text-gray-400' : 'text-gray-800')}`}>
                                                        {comment.authorName}
                                                    </span>
                                                    <span className={`${isGossip ? 'text-gray-500' : 'text-gray-700'}`}>{comment.content}</span>
                                                    
                                                    {/* Actions */}
                                                    <div className="flex gap-3 mt-1 text-[10px] text-gray-400">
                                                        <button 
                                                            onClick={() => onLikeComment && onLikeComment(post.id, comment.id)}
                                                            className="hover:text-pink-500 flex items-center gap-1"
                                                        >
                                                            {comment.likes > 0 && <span>{comment.likes}</span>} <Heart size={10}/>
                                                        </button>
                                                        <button 
                                                            onClick={() => setActiveReplyId(activeReplyId === comment.id ? null : comment.id)}
                                                            className="hover:text-blue-500"
                                                        >
                                                            回复
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Replies */}
                                            {comment.replies && comment.replies.length > 0 && (
                                                <div className="ml-4 mt-2 pl-2 border-l-2 border-gray-200 space-y-2">
                                                    {comment.replies.map(reply => (
                                                        <div key={reply.id} className="text-xs">
                                                            <span className={`font-bold mr-1 ${reply.isPlayer ? 'text-indigo-600' : 'text-gray-600'}`}>{reply.authorName}:</span>
                                                            <span className="text-gray-500">{reply.content}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}

                                            {/* Reply Input */}
                                            {activeReplyId === comment.id && (
                                                <div className="flex gap-2 mt-2 ml-4 animate-in slide-in-from-top-1">
                                                    <input 
                                                        type="text" 
                                                        placeholder={`回复 ${comment.authorName}...`}
                                                        value={replyDrafts[comment.id] || ""}
                                                        onChange={(e) => setReplyDrafts({...replyDrafts, [comment.id]: e.target.value})}
                                                        onKeyDown={(e) => e.key === 'Enter' && submitReply(post.id, comment.id)}
                                                        className="flex-1 rounded-md px-2 py-1 text-xs border border-gray-300 focus:border-blue-500 outline-none"
                                                        autoFocus
                                                    />
                                                    <button onClick={() => submitReply(post.id, comment.id)} className="text-blue-500 hover:text-blue-700">
                                                        <CornerDownRight size={14}/>
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    ))}

                                    {/* Main Comment Input */}
                                    <div className="flex gap-2 mt-3">
                                        <input 
                                            type="text" 
                                            placeholder="发布你的评论..."
                                            value={commentDrafts[post.id] || ""}
                                            onChange={(e) => setCommentDrafts({...commentDrafts, [post.id]: e.target.value})}
                                            onKeyDown={(e) => e.key === 'Enter' && submitComment(post.id)}
                                            className={`flex-1 rounded-full px-4 py-1.5 text-sm outline-none transition-all border ${isGossip ? 'bg-gray-800 border-gray-600 text-gray-300 focus:border-gray-500' : 'bg-white border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-200'}`}
                                        />
                                        <button 
                                            onClick={() => submitComment(post.id)}
                                            disabled={!commentDrafts[post.id]?.trim()}
                                            className="p-1.5 bg-blue-500 text-white rounded-full hover:bg-blue-600 disabled:opacity-50 disabled:bg-gray-300 transition-colors"
                                        >
                                            <Send size={16} className="ml-0.5 mt-0.5"/>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}

                    {displayedPosts.length > visibleCount && (
                        <button 
                            onClick={() => setVisibleCount(p => p + 20)}
                            className="w-full py-3 text-sm font-bold text-gray-500 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
                        >
                            加载更多
                        </button>
                    )}
                </div>
            </div>

            {/* RIGHT SIDEBAR: Suggested / Following Split */}
            {/* Using key to force update when following list changes */}
            <div className="w-72 bg-white border-l border-gray-200 flex-col hidden lg:flex" key={followingIds.length}>
                
                {/* 1. MY FOLLOWS SECTION */}
                {followingWorkers.length > 0 && (
                    <div className="flex flex-col border-b border-gray-100">
                        <div className="text-xs font-bold text-gray-400 uppercase tracking-wider p-4 pb-2">
                            我的关注
                        </div>
                        <div className="space-y-1 p-2">
                            {followingWorkers.map(w => (
                                <div 
                                    key={w.id} 
                                    className={`flex items-center gap-3 p-2 rounded cursor-pointer transition-colors ${filterAuthorId === w.id ? 'bg-blue-50 border border-blue-100' : 'hover:bg-gray-50 border border-transparent'}`}
                                    onClick={() => setFilterAuthorId(w.id)}
                                >
                                    <Avatar worker={w} size={32} className="bg-gray-100"/>
                                    <div className="flex-1 min-w-0">
                                        <div className="text-sm font-bold text-gray-700 truncate">{w.name}</div>
                                        <div className="text-xs text-gray-400 truncate">{w.assignedCellId ? "工作中" : "摸鱼中"}</div>
                                    </div>
                                    {onToggleFollow && (
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); onToggleFollow(w.id); }}
                                            className="text-xs font-bold text-gray-400 hover:text-red-500 px-2 py-1 rounded bg-gray-50 hover:bg-red-50"
                                        >
                                            取关
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* 2. SUGGESTED SECTION */}
                <div className="flex-1 flex flex-col min-h-0">
                    <div className="text-xs font-bold text-gray-400 uppercase tracking-wider p-4 pb-2">
                        {followingWorkers.length > 0 ? "更多推荐" : "推荐关注"}
                    </div>
                    <div className="space-y-1 p-2 overflow-y-auto custom-scrollbar">
                        {suggestedWorkers.length > 0 ? (
                            suggestedWorkers.map(w => (
                                <div key={w.id} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded border border-transparent">
                                    <Avatar worker={w} size={32} className="bg-gray-100"/>
                                    <div className="flex-1 min-w-0">
                                        <div className="text-sm font-bold text-gray-700 truncate">{w.name}</div>
                                        <div className="text-xs text-gray-400 truncate">Lv.{w.rpg?.level || 1} {w.personality}</div>
                                    </div>
                                    {onToggleFollow && (
                                        <button 
                                            onClick={() => onToggleFollow(w.id)}
                                            className="text-xs font-bold text-blue-600 hover:bg-blue-50 px-2 py-1 rounded border border-blue-100"
                                        >
                                            关注
                                        </button>
                                    )}
                                </div>
                            ))
                        ) : (
                            <div className="space-y-3 px-2">
                                <div className="flex items-center gap-3 opacity-60">
                                    <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                                    <div className="flex-1">
                                        <div className="text-sm font-bold text-gray-700">食堂阿姨</div>
                                        <div className="text-xs text-gray-400">手不抖，肉管够</div>
                                    </div>
                                    <button className="text-xs font-bold text-blue-500 hover:bg-blue-50 px-2 py-1 rounded">关注</button>
                                </div>
                                <div className="text-center text-xs text-gray-400 py-4">暂无其他推荐，快去雇佣更多员工吧！</div>
                            </div>
                        )}
                    </div>
                </div>
                
                <div className="mt-auto border-t border-gray-100 pt-4 pb-4 text-[10px] text-gray-400 leading-relaxed text-center">
                    Moyu Inc. © 2026<br/>
                    本平台内容纯属虚构<br/>
                    如有雷同，算我抄你
                </div>
            </div>
        </div>
    );
};
