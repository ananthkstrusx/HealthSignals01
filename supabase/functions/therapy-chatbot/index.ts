
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

interface CBTResponse {
  response: string;
  technique: string;
  affirmations: string[];
  actionTasks: string[];
  sentiment: 'positive' | 'neutral' | 'negative';
  interventionLevel: 'low' | 'medium' | 'high';
}

serve(async (req: Request) => {
  const origin = req.headers.get('origin')
  const corsHeaders = getSecureCorsHeaders(origin || undefined)
  
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { userMessage, moodContext, sessionHistory, currentTechnique } = await req.json();
    
    console.log('Processing CBT therapy response for user message:', userMessage.substring(0, 50));

    // Analyze user message for sentiment and intervention needs
    const sentiment = analyzeSentiment(userMessage);
    const interventionLevel = determineInterventionLevel(userMessage, moodContext);
    
    // Generate CBT response based on user needs
    const response = generateCBTResponse(userMessage, sentiment, interventionLevel, sessionHistory);
    
    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('CBT therapy chatbot error:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : String(error),
        response: "I'm here to support you. Can you tell me more about how you're feeling?",
        technique: "Supportive Listening",
        affirmations: ["Your feelings are valid", "You are not alone"],
        actionTasks: [],
        sentiment: "neutral",
        interventionLevel: "low"
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

function analyzeSentiment(message: string): 'positive' | 'neutral' | 'negative' {
  const positiveWords = ['good', 'great', 'happy', 'better', 'excited', 'grateful', 'hopeful', 'confident'];
  const negativeWords = ['sad', 'depressed', 'anxious', 'worried', 'terrible', 'awful', 'hopeless', 'overwhelmed'];
  
  const words = message.toLowerCase().split(/\s+/);
  let positiveCount = 0;
  let negativeCount = 0;
  
  words.forEach(word => {
    if (positiveWords.includes(word)) positiveCount++;
    if (negativeWords.includes(word)) negativeCount++;
  });
  
  if (positiveCount > negativeCount) return 'positive';
  if (negativeCount > positiveCount) return 'negative';
  return 'neutral';
}

function determineInterventionLevel(message: string, moodContext: any): 'low' | 'medium' | 'high' {
  const highRiskIndicators = ['suicide', 'kill myself', 'end it all', 'no point', 'hopeless'];
  const mediumRiskIndicators = ['overwhelmed', 'can\'t cope', 'too much', 'exhausted', 'alone'];
  
  const lowerMessage = message.toLowerCase();
  
  if (highRiskIndicators.some(indicator => lowerMessage.includes(indicator))) {
    return 'high';
  }
  
  if (mediumRiskIndicators.some(indicator => lowerMessage.includes(indicator)) || 
      (moodContext?.mood_score && moodContext.mood_score < 4)) {
    return 'medium';
  }
  
  return 'low';
}

function generateCBTResponse(
  userMessage: string, 
  sentiment: string, 
  interventionLevel: string, 
  sessionHistory: any[]
): CBTResponse {
  
  const responses = {
    high: {
      response: "I hear that you're going through a really difficult time right now. Your feelings are important, and I want you to know that support is available. Let's work together on some strategies that might help you feel safer and more grounded.",
      technique: "Crisis Intervention & Safety Planning",
      affirmations: [
        "Your life has value and meaning",
        "These intense feelings can change",
        "You deserve support and care",
        "You have survived difficult times before"
      ],
      actionTasks: [
        "Call a crisis helpline: 988",
        "Reach out to a trusted friend or family member",
        "Practice grounding: name 5 things you can see, 4 you can touch, 3 you can hear",
        "Consider going to your nearest emergency room if you feel unsafe"
      ]
    },
    medium: {
      response: "It sounds like you're dealing with some challenging feelings right now. That takes courage to share. Let's explore some coping strategies that might help you manage these emotions more effectively.",
      technique: "Cognitive Restructuring",
      affirmations: [
        "You have the strength to work through this",
        "Difficult emotions are temporary",
        "You are capable of positive change",
        "Taking care of yourself is important"
      ],
      actionTasks: [
        "Practice deep breathing for 5 minutes",
        "Write down three thoughts you're having and question their accuracy",
        "Go for a short walk or do gentle stretching",
        "Reach out to someone you trust"
      ]
    },
    low: {
      response: "Thank you for sharing that with me. It's great that you're taking time to reflect on your experiences. Let's continue building on your self-awareness and coping skills.",
      technique: "Mindfulness & Self-Reflection",
      affirmations: [
        "You are taking positive steps by being here",
        "Self-awareness is a sign of growth",
        "You have the ability to guide your own healing",
        "Every small step matters"
      ],
      actionTasks: [
        "Practice a 5-minute mindfulness exercise",
        "Journal about one positive thing from your day",
        "Set a small, achievable goal for tomorrow",
        "Practice gratitude by listing three things you appreciate"
      ]
    }
  };
  
  const baseResponse = responses[interventionLevel as keyof typeof responses];
  
  // Customize response based on sentiment
  if (sentiment === 'positive') {
    baseResponse.response = "I'm so glad to hear some positive energy in your message! " + baseResponse.response;
    baseResponse.affirmations.unshift("Your positive outlook is a strength");
  } else if (sentiment === 'negative') {
    baseResponse.response = "I can hear the pain in your words, and I want you to know that you're not alone. " + baseResponse.response;
  }
  
  return {
    ...baseResponse,
    sentiment: sentiment as 'positive' | 'neutral' | 'negative',
    interventionLevel: interventionLevel as 'low' | 'medium' | 'high'
  };
}
