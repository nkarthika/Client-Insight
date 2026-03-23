import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { conversationText, clientName } = await req.json();
    
    if (!conversationText || !clientName) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: conversationText and clientName' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      console.error('LOVABLE_API_KEY is not configured');
      return new Response(
        JSON.stringify({ error: 'AI service not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Analyzing conversation for client: ${clientName}`);

    const systemPrompt = `You are an expert client relationship analyst. Analyze the following conversation and provide insights about the client's sentiment and deal risk.

You must respond with a JSON object containing exactly these fields:
- sentiment: one of "positive", "neutral", or "negative"
- riskLevel: one of "low", "medium", or "high"  
- keyConcerns: a brief summary of the main concerns or issues mentioned (2-3 sentences max)
- recommendedAction: a specific actionable next step to take with this client (1-2 sentences max)

Base your analysis on:
- The tone and language used by the client
- Any concerns, complaints, or hesitations expressed
- Signs of engagement or disengagement
- Urgency or timeline mentions
- Budget or pricing discussions

Respond ONLY with valid JSON, no additional text.`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Client Name: ${clientName}\n\nConversation:\n${conversationText}` }
        ],
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        console.error('Rate limit exceeded');
        return new Response(
          JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (response.status === 402) {
        console.error('Payment required');
        return new Response(
          JSON.stringify({ error: 'AI credits exhausted. Please add more credits.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      const errorText = await response.text();
      console.error('AI gateway error:', response.status, errorText);
      return new Response(
        JSON.stringify({ error: 'AI analysis failed' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const aiResponse = await response.json();
    const content = aiResponse.choices?.[0]?.message?.content;

    if (!content) {
      console.error('No content in AI response');
      return new Response(
        JSON.stringify({ error: 'Invalid AI response' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('AI response content:', content);

    // Parse the JSON response from AI
    let analysis;
    try {
      // Remove any markdown code blocks if present
      const cleanContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      analysis = JSON.parse(cleanContent);
    } catch (parseError) {
      console.error('Failed to parse AI response:', parseError, content);
      return new Response(
        JSON.stringify({ error: 'Failed to parse AI analysis' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate the response structure
    const validSentiments = ['positive', 'neutral', 'negative'];
    const validRiskLevels = ['low', 'medium', 'high'];

    if (!validSentiments.includes(analysis.sentiment)) {
      analysis.sentiment = 'neutral';
    }
    if (!validRiskLevels.includes(analysis.riskLevel)) {
      analysis.riskLevel = 'medium';
    }

    console.log('Analysis complete:', analysis);

    return new Response(
      JSON.stringify({
        sentiment: analysis.sentiment,
        riskLevel: analysis.riskLevel,
        keyConcerns: analysis.keyConcerns || 'No specific concerns identified.',
        recommendedAction: analysis.recommendedAction || 'Follow up with the client.',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in analyze-conversation:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error occurred' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
