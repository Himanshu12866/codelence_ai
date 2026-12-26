const SECRET_PATTERNS = [
  {
    name: "Private key",
    pattern:
      /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----/,
  },
  {
    name: "GitHub token",
    pattern:
      /\b(?:ghp_|gho_|ghu_|ghs_|ghr_|github_pat_)[a-zA-Z0-9_]{20,}\b/,
  },
  {
    name: "AWS access key",
    pattern: /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/,
  },
  {
    name: "Google API key",
    pattern: /\bAIza[0-9A-Za-z_-]{35}\b/,
  },
  {
    name: "OpenAI-style API key",
    pattern: /\bsk-(?:proj-)?[a-zA-Z0-9_-]{20,}\b/,
  },
  {
    name: "Database credentials",
    pattern:
      /(?:postgres(?:ql)?|mongodb(?:\+srv)?|mysql):\/\/[^:\s]+:[^@\s]+@/i,
  },
  {
    name: "Hardcoded secret",
    pattern:
      /(?:api[_-]?key|secret[_-]?key|password|access[_-]?token|jwt[_-]?secret)\s*["']?\s*[:=]\s*["'][^"'\r\n]{12,}["']/i,
  },
];

export const detectSecrets = (content) => {
  return SECRET_PATTERNS
    .filter(({ pattern }) => pattern.test(content))
    .map(({ name }) => name);
};

export const isBinaryContent = (content) => {
  if (content.includes("\u0000")) {
    return true;
  }

  // Invalid UTF-8 replacement characters.
  if (content.includes("\uFFFD")) {
    return true;
  }

  return false;
};

export const validateSourceContent = (content) => {
  if (!content?.trim()) {
    return {
      valid: false,
      reason: "Empty file",
    };
  }

  if (isBinaryContent(content)) {
    return {
      valid: false,
      reason: "Binary or unsupported content",
    };
  }

  const secrets = detectSecrets(content);

  if (secrets.length > 0) {
    return {
      valid: false,
      reason: "Potential sensitive credentials",
      detectedTypes: secrets,
    };
  }

  return {
    valid: true,
  };
};