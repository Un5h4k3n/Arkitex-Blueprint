
import { google } from '@ai-sdk/google';
import { generateText } from 'ai';

const MODELS = {
  FAST: 'gemini-2.0-flash',
  POWERFUL: 'gemini-1.5-pro',
};

/**
 * Analyzes a project-related image (whiteboard, flowchart, diagram) using Gemini Vision.
 * Returns a detailed contextual summary to inform discovery questionnaires.
 */
export async function analyzeProjectImage(imageBuffer: Buffer, mimeType: string): Promise<string> {
  const systemPrompt = `You are an expert analyst specialized in decoding professional diagrams, whiteboards, and flowcharts. 
Your goal is to extract deep contextual intelligence from the provided image to inform a requirements gathering process.

Focus on:
1. **Structural Workflow**: What is the sequence of events or data flow?
2. **Key Entities**: What departments, systems, or stakeholders are represented?
3. **Implicit Rules**: Are there decision diamonds, constraints, or SLA requirements visible?
4. **Pain Points/Gaps**: If it's a "Current State" diagram, identify potential bottlenecks.
5. **Technical Stack**: Identify any mentioned software, protocols, or infrastructure.

Output Format: A comprehensive summary starting with an overview, followed by specific technical/business insights extracted. 
Strictly stick to what is visible or strongly implied.`;

  try {
    const { text } = await generateText({
      model: google(MODELS.FAST), // Use 2.0 Flash for vision speed
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Please analyze this project resource image and provide a detailed analysis for my discovery phase.',
            },
            {
              type: 'image',
              image: imageBuffer,
            },
          ],
        },
      ],
    });

    return text;
  } catch (error) {
    console.error('Vision Analysis Error:', error);
    throw new Error('Failed to analyze the image. Please ensure the image is clear and try again.');
  }
}
