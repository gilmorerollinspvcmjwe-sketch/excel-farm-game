
export type PostType = 
  | 'TWEET'       // Short rant/status
  | 'ARTICLE'     // Long form article/guide
  | 'OFFER'       // Salary comparison/Job offer
  | 'VOTE'        // Polls
  | 'GROUP_BUY'   // Afternoon tea / Group order
  | 'GOSSIP'      // Anonymous rumors
  | 'HELP'        // Asking for items/help
  | 'SYSTEM_AD'   // System announcements
  | 'ANNOUNCEMENT'; // Player/Boss official posts

export type PostIntent = 
  | 'VENT'        // Complain about work/life
  | 'FLEX'        // Show off achievements/wealth
  | 'CONNECT'     // Socializing/Gossip
  | 'SEEK'        // Asking for help
  | 'OBSERVE'     // Neutral observation/News
  | 'REVEAL';     // Exposing secrets

export interface MoyuComment {
  id: string;
  authorId?: string; // Optional if anonymous or player
  authorName: string;
  content: string;
  isPlayer?: boolean;
  timestamp: number; // Game Day or Tick
  likes: number;
  replies?: MoyuComment[]; // NEW: Nested replies
}

export interface MoyuPost {
  id: string;
  authorId: string; // Worker ID or 'PLAYER'
  authorName: string; 
  authorTitle: string; // "Anoymous Farmer", "Senior Weeder", etc.
  avatarRef: number;
  
  type: PostType;
  intent: PostIntent;
  
  title?: string;      // Required for ARTICLE
  content: string;     // Markdown supported
  images?: string[];   // Placeholder for image URLs or base64
  
  // New: Rich Content Payload
  payload?: {
      // For VOTE
      options?: string[];
      voteCounts?: number[]; // Index mapped to options
      userVotedIndex?: number; // Tracks player choice
      
      // For GROUP_BUY
      targetItem?: string;
      cost?: number;
      minParticipants?: number;
      maxParticipants?: number;
      currentParticipants?: number;
      hasJoined?: boolean; // Tracks player participation

      // For HELP
      reward?: number;
      isSolved?: boolean;
  };

  isAnonymous?: boolean; // For GOSSIP

  // Social Metrics
  likes: number;
  views: number;
  comments: MoyuComment[];
  
  // Metadata
  timestamp: number;   // Game Day
  tags: string[];      // e.g. ["#WorkLife", "#Salary"]
  sentiment: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL';
  
  // Logic Flags
  hasTriggeredHerd?: boolean; // Prevent repeating herd comments
  likedByPlayer?: boolean; // NEW: Track player like status
}

export interface TrendingTopic {
  rank: number;
  keyword: string; // e.g. "#FarmBankruptcy"
  heat: number;    // Calculated popularity score
  trend: 'UP' | 'DOWN' | 'NEW' | 'SAME';
}

export interface SocialState {
  posts: MoyuPost[];
  trending: TrendingTopic[];
  unreadCount: number;
  lastUpdateDay: number; // To track when to generate new content
  followingIds: string[]; // NEW: IDs of workers the player follows
}
