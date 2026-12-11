import os
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv(override=False)

GEMINI_ENABLED = os.getenv("GEMINI_ENABLED", "1") == "1"
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

if GEMINI_ENABLED and GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)
    model = genai.GenerativeModel('gemini-flash-latest')
else:
    model = None

def generate_answer(question: str, context: str, level: str = "intermediate") -> str | None:
    """
    Generates an answer using Gemini based on the provided context.
    Returns None if Gemini is disabled or fails.
    """
    if not model:
        return None

    prompt = f"""You are an expert AI Tutor. Answer the user's question helpfuly and accurately.
    
    Context from uploaded documents:
    {context}
    
    Question: {question}
    
    Target Audience Level: {level}
    
    Instructions:
    1. FIRST, check if the answer is in the provided context. If yes, answer using ONLY that context and cite the source.
    2. If the answer is NOT in the context, use your general knowledge to answer the question.
    3. If using general knowledge, mention that the answer is from general knowledge and not the uploaded documents.
    4. Keep the tone encouraging and educational.
    """

    try:
        response = model.generate_content(
            prompt,
            generation_config=genai.types.GenerationConfig(
                temperature=0.2,
                max_output_tokens=1024,
            )
        )
        return response.text
    except Exception as e:
        print(f"Gemini Error: {e}")
        return None

def generate_quiz_questions(topic: str, num_questions: int = 5, level: str = "intermediate") -> str | None:
    """
    Generates quiz questions in JSON format.
    """
    if not model:
        return None
    
    prompt = f"""Generate {num_questions} multiple-choice questions about "{topic}" for a {level} level student.
    Return the output as a raw JSON array of objects. 
    Do not include markdown formatting (no ```json or ```).
    Ensure the output is valid JSON.
    
    Format:
    [
        {{
            "question": "Question text",
            "options": ["Option A", "Option B", "Option C", "Option D"],
            "answer_index": 0  // 0-based index of correct option
        }}
    ]
    """
    
    try:
        response = model.generate_content(
            prompt,
             generation_config=genai.types.GenerationConfig(
                temperature=0.4,
                max_output_tokens=2048,
            )
        )
        return response.text
    except Exception as e:
        print(f"Gemini Quiz Error: {e}")
        return None


def generate_study_summary(sections: list[dict], level: str = "intermediate") -> dict | None:
    """Ask Gemini for a compact outline based on extracted text only."""
    if not model or not sections:
        return None

    import json
    excerpt = "\n\n".join(
        f"[Page {section['page']} / {section['heading']}]\n{section['text'][:1800]}"
        for section in sections[:12]
    )
    prompt = f"""Create a useful study summary for a {level} learner from these extracted notes.
Use only the notes. Do not invent facts. Return raw JSON, no markdown, in this shape:
{{"overview":"2-3 sentences","key_points":["..."],"key_terms":[{{"term":"...","definition":"..."}}],"revision_questions":["..."]}}
Keep it concise, accurate, and readable. If the notes are incomplete, say so in overview.

NOTES:
{excerpt}
"""
    try:
        response = model.generate_content(
            prompt,
            generation_config=genai.types.GenerationConfig(
                temperature=0.2,
                max_output_tokens=1600,
                response_mime_type="application/json",
            ),
        )
        return json.loads(response.text)
    except Exception as e:
        print(f"Gemini Summary Error: {e}")
        return None
