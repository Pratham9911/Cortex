import os
import json

from services.llm_factory import call_fireworks_chat_completion

FIREWORKS_API_KEY = os.getenv("FIREWORKS_API_KEY")


def decompose_query(query: str) -> dict:
    """
    Decomposes the query into at most 3 natural-language subqueries of type
    'project_knowledge' or 'web_search'.
    If the query does not require decomposition, returns a single query.
    """
    prompt = f"""
You are a multi-hop query decomposition agent for an enterprise RAG system.

Your job is to break a complex question into independently searchable subqueries.

Types:
- project_knowledge
- web_search
User Query:
{query}
Rules:
- Preserve the user's intent and comparison dimension.
- Do not split mechanically.
- Keep important qualifiers and context.
- Do not invent new concepts.
- Return ONLY valid JSON.
- Return at most 3 subqueries, and use 2 only when the question genuinely
  requires two independent searches.
- Each search_query must be a clear natural-language sentence that preserves
  the subject, comparison dimension, and important qualifiers. Do not return
  keyword fragments.

Example:

Input:
Compare teacher portal requirements with student portal requirements.

Output:
{{
  "queries": [
    {{
      "type": "project_knowledge",
      "search_query": "teacher portal requirements"
    }},
    {{
      "type": "project_knowledge",
      "search_query": "student portal requirements"
    }}
  ]
}}

Input:
Compare the incident happened to engineers in our company with any similar incident in India.

Output:
{{
  "queries": [
    {{
      "type": "project_knowledge",
      "search_query": "engineering incident involving engineers in our company"
    }},
    {{
      "type": "web_search",
      "search_query": "major engineering incident in India"
    }}
  ]
}}


"""
    VALID_FALLBACK = {
        "queries": [
            {
                "type": "project_knowledge",
                "search_query": query
            }
        ]
    }

    if not FIREWORKS_API_KEY:
        return VALID_FALLBACK

    try:
        payload = {
            "temperature": 0,
            "max_tokens": 512,
            "reasoning_effort": "none",
            "messages": [
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            "response_format": {"type": "json_object"}
        }

        response_data = call_fireworks_chat_completion(payload, timeout=30)

        content = (response_data["choices"][0]["message"].get("content") or "").strip()
        if content.startswith("```"):
            content = content.strip("`")
            if content.lower().startswith("json"):
                content = content[4:].strip()

        result = json.loads(content)
        
        # Validation
        if not isinstance(result, dict) or "queries" not in result:
            return VALID_FALLBACK
            
        queries = result["queries"]
        if not isinstance(queries, list) or len(queries) == 0:
            return VALID_FALLBACK
            
        validated_queries = []
        for q in queries:
            if not isinstance(q, dict):
                continue
            q_type = q.get("type")
            search_query = q.get("search_query")
            
            if q_type not in ["project_knowledge", "web_search"]:
                q_type = "project_knowledge"
                
            if search_query and isinstance(search_query, str):
                validated_queries.append({
                    "type": q_type,
                    "search_query": search_query.strip()
                })
                
        if not validated_queries:
            return VALID_FALLBACK
            
        return {"queries": validated_queries}

    except Exception as exc:
        print(f"[Multi-Hop Decomposer] Error ({exc}), using fallback query.")
        return VALID_FALLBACK
