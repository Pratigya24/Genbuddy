const Groq = require("groq-sdk")
const puppeteer = require("puppeteer")

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
})

async function generateInterviewReport({ resume, selfDescription, jobDescription }) {

    const prompt = `You are an expert interview coach. Analyze the candidate and job description below, then return a detailed JSON report.

JOB DESCRIPTION:
${jobDescription}

CANDIDATE RESUME:
${resume || "Not provided"}

CANDIDATE SELF DESCRIPTION:
${selfDescription || "Not provided"}

You MUST return a JSON object with EXACTLY these fields populated with real, detailed content:

{
  "title": "exact job title extracted from the job description",
  "matchScore": <number between 0-100 based on how well candidate matches>,
  "technicalQuestions": [
    {
      "question": "specific technical question relevant to this role",
      "intention": "why interviewer asks this - what they want to assess",
      "answer": "detailed model answer with key points to cover"
    }
  ],
  "behavioralQuestions": [
    {
      "question": "behavioral question using STAR method",
      "intention": "what trait or competency this question assesses",
      "answer": "how to structure the answer with example talking points"
    }
  ],
  "skillGaps": [
    {
      "skill": "specific skill name",
      "severity": "low"
    }
  ],
  "preparationPlan": [
    {
      "day": 1,
      "focus": "topic to focus on this day",
      "tasks": ["task 1", "task 2", "task 3"]
    }
  ]
}

STRICT RULES:
- technicalQuestions MUST have AT LEAST 5 questions
- behavioralQuestions MUST have AT LEAST 4 questions
- skillGaps MUST have AT LEAST 3 items
- preparationPlan MUST have AT LEAST 5 days
- Every string field must be a plain STRING (not an object, not nested)
- severity must be exactly one of: "low", "medium", "high"
- Return ONLY the JSON object, no markdown, no explanation, no code blocks`

    const response = await groq.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages: [
            {
                role: "system",
                content: "You are an expert interview coach and career advisor. You always respond with valid JSON only. Never use markdown code blocks. Never return empty arrays. Always populate all fields with detailed, relevant content."
            },
            {
                role: "user",
                content: prompt
            }
        ],
        temperature: 0.7,
        max_tokens: 8000,
        response_format: { type: "json_object" }
    })

    const text = response.choices[0].message.content
    console.log("Groq raw response (first 500 chars):", text.slice(0, 500))

    let parsed
    try {
        parsed = JSON.parse(text)
    } catch (e) {
        const match = text.match(/\{[\s\S]*\}/)
        if (match) {
            parsed = JSON.parse(match[0])
        } else {
            throw new Error("Failed to parse Groq response as JSON: " + e.message)
        }
    }

    // Validate arrays are populated
    if (!parsed.technicalQuestions || parsed.technicalQuestions.length === 0) {
        throw new Error("AI returned empty technicalQuestions — retrying may help")
    }

    return parsed
}

async function generatePdfFromHtml(htmlContent) {
    const browser = await puppeteer.launch({
        args: ["--no-sandbox", "--disable-setuid-sandbox"]
    })
    const page = await browser.newPage()
    await page.setContent(htmlContent, { waitUntil: "networkidle0" })

    const pdfBuffer = await page.pdf({
        format: "A4",
        margin: {
            top: "20mm",
            bottom: "20mm",
            left: "15mm",
            right: "15mm"
        }
    })

    await browser.close()
    return pdfBuffer
}

async function generateResumePdf({ resume, selfDescription, jobDescription }) {

    const prompt = `Create a professional, ATS-friendly resume in HTML format for this candidate.

JOB DESCRIPTION:
${jobDescription}

CANDIDATE RESUME/EXPERIENCE:
${resume || "Not provided"}

CANDIDATE SELF DESCRIPTION:
${selfDescription || "Not provided"}

Return a JSON object with a single key "html" containing the complete HTML resume as a string.
The HTML must:
- Be a complete, self-contained HTML document with inline CSS
- Look professional and clean
- Be ATS-friendly and tailored to the job description
- Be 1-2 pages when printed
- Use a simple color scheme with dark headings and subtle accents
- NOT sound AI-generated

Return ONLY: { "html": "<full html string here>" }`

    const response = await groq.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages: [
            {
                role: "system",
                content: "You are an expert resume writer. Respond with valid JSON only. The JSON must have exactly one key 'html' containing the complete HTML resume as a string. No markdown, no code blocks."
            },
            {
                role: "user",
                content: prompt
            }
        ],
        temperature: 0.7,
        max_tokens: 4096,
        response_format: { type: "json_object" }
    })

    const text = response.choices[0].message.content
    const jsonContent = JSON.parse(text)
    const pdfBuffer = await generatePdfFromHtml(jsonContent.html)
    return pdfBuffer
}

module.exports = { generateInterviewReport, generateResumePdf }