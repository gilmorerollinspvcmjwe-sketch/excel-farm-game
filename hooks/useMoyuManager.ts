
import { useCallback } from 'react';
import { GameState, PostType } from '../types';
import * as MoyuSystem from '../systems/moyuSystem';

export function useMoyuManager(
    state: GameState,
    setState: React.Dispatch<React.SetStateAction<GameState>>,
    addLog: (message: string, options?: any) => void
) {
    const handleLikePost = useCallback((postId: string) => {
        setState(prev => ({
            ...prev,
            social: MoyuSystem.likePost(prev.social, postId)
        }));
    }, [setState]);

    const handleReadPosts = useCallback(() => {
        setState(prev => ({
            ...prev,
            social: MoyuSystem.readAllPosts(prev.social)
        }));
    }, [setState]);

    const handlePostComment = useCallback((postId: string, content: string, alias: string) => {
        setState(prev => ({
            ...prev,
            social: MoyuSystem.addPlayerComment(prev.social, postId, content, alias)
        }));
    }, [setState]);

    const handleReplyComment = useCallback((postId: string, commentId: string, content: string, alias: string) => {
        setState(prev => ({
            ...prev,
            social: MoyuSystem.replyToComment(prev.social, postId, commentId, content, alias)
        }));
    }, [setState]);

    const handleLikeComment = useCallback((postId: string, commentId: string) => {
        setState(prev => ({
            ...prev,
            social: MoyuSystem.likeComment(prev.social, postId, commentId)
        }));
    }, [setState]);

    const handleToggleFollow = useCallback((workerId: string) => {
        setState(prev => ({
            ...prev,
            social: MoyuSystem.toggleFollowWorker(prev.social, workerId)
        }));
    }, [setState]);

    const handlePlayerPost = useCallback((content: string, alias: string, type: PostType) => {
        if (!content.trim()) return;
        setState(prev => ({
            ...prev,
            social: MoyuSystem.createPlayerPost(prev.social, content, alias, type)
        }));
        addLog("动态发布成功！", { type: 'system', severity: 'success' });
    }, [setState, addLog]);

    const handleVote = useCallback((postId: string, optionIdx: number) => {
        setState(prev => ({
            ...prev,
            social: MoyuSystem.castVote(prev.social, postId, optionIdx)
        }));
    }, [setState]);

    const handleJoinGroupBuy = useCallback((postId: string) => {
        setState(prev => ({
            ...prev,
            social: MoyuSystem.joinGroupBuy(prev.social, postId)
        }));
    }, [setState]);

    return {
        handleLikePost,
        handleReadPosts,
        handlePostComment,
        handleToggleFollow,
        handlePlayerPost,
        handleVote,
        handleJoinGroupBuy,
        handleReplyComment,
        handleLikeComment
    };
}
