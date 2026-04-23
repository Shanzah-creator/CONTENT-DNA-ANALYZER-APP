const express = require('express');
const cors = require('cors');
const path = require('path');
const { Anthropic } = require('@anthropic-ai/sdk');
require('dotenv').config();

const app = express();
const PORT = 5001;

// Initialize Anthropic client
const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Main route - serve index.html
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Analyze brief route with Claude
app.post('/analyze-brief', async (req, res) => {
  try {
    const { brief, contentPieces } = req.body;

    if (!contentPieces || contentPieces.length < 2) {
      return res.json({
        compatibility_score: 0,
        reasoning: 'Need at least 2 content pieces to analyze.',
        deviations_from: [],
        specific_recommendations: []
      });
    }

    // Get top performers
    const winners = contentPieces.filter(p => p.score >= 7);
    const allPieces = winners.length > 0 ? winners : contentPieces;

    // Calculate metrics from winners
    const avgLength = allPieces.reduce((sum, p) => sum + p.text.length, 0) / allPieces.length;
    const avgTraffic = allPieces.reduce((sum, p) => sum + p.traffic, 0) / allPieces.length;
    const avgConversion = allPieces.reduce((sum, p) => sum + p.conversion, 0) / allPieces.length;

    // Prepare content summary for Claude
    let contentSummary = "Here are the user's content pieces:\n\n";
allPieces.forEach((piece, index) => {
  contentSummary += "Content " + (index + 1) + ": \"" + piece.title + "\"\n";
  contentSummary += "Type: " + piece.type + " | Traffic: " + piece.traffic + " | Conversion: " + piece.conversion + "% | Score: " + piece.score.toFixed(1) + "/10\n";
  contentSummary += "Preview: " + piece.text.substring(0, 200) + "...\n\n";
});

    // Create the prompt for Claude
    const analysisPrompt = `You are a content strategy expert. Analyze this new content brief against the user's winning content patterns.

${contentSummary}

NEW BRIEF TO ANALYZE:
Title: "${brief.title}"
Description: "${brief.description}"
Target Word Count: ${brief.length} words
Target Audience: "${brief.audience}"

Based on the winning content patterns above, provide:
1. A compatibility score (0-10) - how well this brief aligns with winning patterns
2. Key insights about alignment/misalignment
3. Specific recommendations to improve the brief

Consider:
- Does the length match winning content?
- Is the audience well-defined and matching?
- Does the topic relate to successful content?
- Is the description detailed enough?
- What patterns from winners should they follow?

Respond ONLY as valid JSON (no markdown, no code blocks) with this exact structure:
{
  "compatibility_score": <number 0-10>,
  "reasoning": "<1-2 sentence summary>",
  "key_insights": [
    {"title": "<insight title>", "description": "<detailed insight>"}
  ],
  "deviations": [
    {"issue": "<what's different>", "why_it_matters": "<why this impacts performance>", "recommendation": "<how to fix it>"}
  ],
  "actionable_recommendations": [
    {"title": "<recommendation title>", "description": "<specific action>"}
  ]
}`;

    // Call Claude API
    const message = await client.messages.create({
      model: 'claude-opus-4-1',
      max_tokens: 1000,
      messages: [
        {
          role: 'user',
          content: analysisPrompt
        }
      ]
    });

    // Extract the response text
    const responseText = message.content[0].text;

    // Parse JSON response
    let analysis;
    try {
      analysis = JSON.parse(responseText);
    } catch (e) {
      // If Claude's response isn't clean JSON, try to extract it
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        analysis = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('Could not parse Claude response');
      }
    }

    // Send back the analysis
    res.json(analysis);

  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({
      compatibility_score: 0,
      reasoning: 'Error analyzing brief. Please try again.',
      error: error.message
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Running on http://localhost:${PORT}`);
});