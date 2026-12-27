import {
  generateCodeEmbedding,
} from "./src/services/embedding.service.js";

const sampleCode = `
const authenticateUser = async (email, password) => {
  const user = await User.findOne({ email });

  if (!user) {
    throw new Error("User not found");
  }

  return bcrypt.compare(password, user.password_hash);
};
`;

try {
  console.log("Testing Gemini embedding...\n");

  const embedding = await generateCodeEmbedding({
    content: sampleCode,
    filePath: "src/services/auth.service.js",
  });

  console.log("Embedding generated successfully!");

  console.log("Dimensions:", embedding.length);

  console.log("First 5 values:", embedding.slice(0, 5));

  console.log(
    "All values are valid:",
    embedding.every(Number.isFinite)
  );

  console.log("\nGemini embedding test passed!");
} catch (error) {
  console.error(
    "Gemini embedding test failed:",
    error.message
  );

  process.exitCode = 1;
}