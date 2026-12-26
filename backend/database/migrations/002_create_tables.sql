-- ==========================================
-- USERS
-- ==========================================

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name VARCHAR(100) NOT NULL,

    email VARCHAR(255) UNIQUE NOT NULL,

    password_hash TEXT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ==========================================
-- REPOSITORIES
-- ==========================================

CREATE TABLE IF NOT EXISTS repositories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    github_id BIGINT NOT NULL,

    owner VARCHAR(255) NOT NULL,

    name VARCHAR(255) NOT NULL,

    full_name VARCHAR(512) NOT NULL,

    url TEXT NOT NULL,

    description TEXT,

    default_branch VARCHAR(255),

    commit_sha VARCHAR(64) NOT NULL,

    language VARCHAR(100),

    stars INTEGER DEFAULT 0,

    forks INTEGER DEFAULT 0,

    total_files INTEGER DEFAULT 0,

    indexed_files INTEGER DEFAULT 0,

    summary TEXT,

    architecture JSONB,

    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (
            status IN (
                'pending',
                'indexing',
                'completed',
                'failed'
            )
        ),

    error_message TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (github_id, commit_sha)
);


-- ==========================================
-- USER REPOSITORIES
-- ==========================================

CREATE TABLE IF NOT EXISTS user_repositories (
    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    repository_id UUID NOT NULL
        REFERENCES repositories(id) ON DELETE CASCADE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (user_id, repository_id)
);


-- ==========================================
-- REPOSITORY FILES
-- ==========================================

CREATE TABLE IF NOT EXISTS repository_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    repository_id UUID NOT NULL
        REFERENCES repositories(id) ON DELETE CASCADE,

    path TEXT NOT NULL,

    filename TEXT NOT NULL,

    extension VARCHAR(30),

    language VARCHAR(100),

    content TEXT NOT NULL,

    size_bytes INTEGER DEFAULT 0,

    total_lines INTEGER DEFAULT 0,

    sha VARCHAR(64),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (repository_id, path)
);


-- ==========================================
-- CODE CHUNKS
-- ==========================================

CREATE TABLE IF NOT EXISTS code_chunks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    file_id UUID NOT NULL
        REFERENCES repository_files(id) ON DELETE CASCADE,

    chunk_index INTEGER NOT NULL,

    content TEXT NOT NULL,

    start_line INTEGER NOT NULL,

    end_line INTEGER NOT NULL,

    embedding VECTOR(768) NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (file_id, chunk_index)
);


-- ==========================================
-- CODE REVIEWS
-- ==========================================

CREATE TABLE IF NOT EXISTS code_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    repository_id UUID NOT NULL
        REFERENCES repositories(id) ON DELETE CASCADE,

    category VARCHAR(30) NOT NULL
        CHECK (
            category IN (
                'bug',
                'security',
                'performance',
                'maintainability',
                'best_practice'
            )
        ),

    severity VARCHAR(20) NOT NULL
        CHECK (
            severity IN (
                'critical',
                'high',
                'medium',
                'low',
                'info'
            )
        ),

    title TEXT NOT NULL,

    description TEXT NOT NULL,

    recommendation TEXT,

    file_path TEXT,

    start_line INTEGER,

    end_line INTEGER,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ==========================================
-- CONVERSATIONS
-- ==========================================

CREATE TABLE IF NOT EXISTS conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL,

    repository_id UUID NOT NULL,

    title VARCHAR(255) DEFAULT 'New conversation',

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (user_id, repository_id)
        REFERENCES user_repositories(user_id, repository_id)
        ON DELETE CASCADE
);


-- ==========================================
-- MESSAGES
-- ==========================================

CREATE TABLE IF NOT EXISTS messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    conversation_id UUID NOT NULL
        REFERENCES conversations(id) ON DELETE CASCADE,

    role VARCHAR(20) NOT NULL
        CHECK (role IN ('user', 'assistant')),

    content TEXT NOT NULL,

    sources JSONB NOT NULL DEFAULT '[]'::jsonb,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ==========================================
-- DISABLE PUBLIC DATA ACCESS
-- ==========================================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE repositories ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_repositories ENABLE ROW LEVEL SECURITY;
ALTER TABLE repository_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE code_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE code_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;