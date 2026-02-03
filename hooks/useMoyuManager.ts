
import { useCallback } from 'react';
import { GameState } from '../types';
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

    // NEW
    const handleToggleFollow = useCallback((workerId: string) => {
        setState(prev => ({
            ...prev,
            social: MoyuSystem.toggleFollowWorker(prev.social, workerId)
        }));
    }, [setState]);

    // NEW
    const handlePlayerPost = useCallback((content: string, alias: string) => {
        if (!content.trim()) return;
        setState(prev => ({
            ...prev,
            social: MoyuSystem.createPlayerPost(prev.social, content, alias)
        }));
        addLog("动态发布成功！", { type: 'system', severity: 'success' });
    }, [setState, addLog]);

    return {
        handleLikePost,
        handleReadPosts,
        handlePostComment,
        handleToggleFollow,
        handlePlayerPost
    };
}
