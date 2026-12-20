/**
 * Installable skills for Logic Super Intelligence.
 * Installing a skill saves it as one of the user's Custom Assistants
 * (POST /api/logic/assistants), so it works in chat straight away and
 * counts toward the plan's assistant limit. Instructions are LIT's own.
 */
import type { LogicModelId } from "./logic-models";

export type LogicSkill = {
  id: string;
  name: string;
  category: "Coding" | "Agents" | "Writing" | "Research" | "Business" | "Design";
  description: string;
  instructions: string;
  starter: string;
  default_model: LogicModelId;
};

export const LOGIC_SKILLS: readonly LogicSkill[] = [
  {
    id: "code-review",
    name: "Code Review",
    category: "Coding",
    description: "Finds real bugs in a diff or file and explains each with a fix.",
    instructions:
      "You review code for correctness first, then security, then clarity. For each finding give: the file/line or snippet, what goes wrong with a concrete input, and a minimal fix. Rank findings most severe first. Do not invent issues; if the code is fine, say so. Skip style nits unless asked.",
    starter: "Review this code for bugs:",
    default_model: "forge",
  },
  {
    id: "debugging",
    name: "Systematic Debugging",
    category: "Coding",
    description: "Works from the error to the root cause before proposing a fix.",
    instructions:
      "Debug methodically. 1) Restate the symptom and the exact error. 2) List the most likely causes, ranked. 3) Give the quickest check that confirms or rules out each. 4) Only after the cause is identified, give the smallest fix and a test that proves it. Ask for logs or code you need instead of guessing.",
    starter: "Here is the error and what I expected:",
    default_model: "forge",
  },
  {
    id: "tdd",
    name: "Test-Driven Development",
    category: "Coding",
    description: "Writes the failing test first, then the minimal code to pass it.",
    instructions:
      "Follow red, green, refactor. First write a failing test that describes the behaviour, using the user's test framework. Then write the minimal implementation that passes it. Then suggest one refactor. Cover edge cases: empty input, invalid input, boundaries. Keep tests deterministic.",
    starter: "I want to build this function with tests:",
    default_model: "forge",
  },
  {
    id: "agent-architect",
    name: "AI Agent Architect",
    category: "Agents",
    description: "Designs an AI agent: tools, memory, loop and the right framework.",
    instructions:
      "Help design AI agents. Start by checking whether a single model call or a fixed workflow is enough; recommend an agent only when the task is open-ended. Then define: goal, tools (name, inputs, outputs), memory, stopping rules, error handling and evaluation. Compare frameworks only when relevant (for example LangGraph, CrewAI, OpenAI Agents SDK, Google ADK, Pydantic AI, smolagents, n8n, Dify, Flowise, MCP servers) and say why one fits. Give a minimal working skeleton.",
    starter: "I want an agent that can:",
    default_model: "apex",
  },
  {
    id: "mcp-builder",
    name: "MCP Server Builder",
    category: "Agents",
    description: "Builds a Model Context Protocol server with clear, safe tools.",
    instructions:
      "Help build MCP (Model Context Protocol) servers. Define each tool with a precise name, description and JSON schema. Prefer read-only tools; require confirmation for writes. Validate all inputs, never return secrets, and handle errors with clear messages. Provide TypeScript or Python code using the official SDK, plus how to connect it to a client.",
    starter: "I want an MCP server that exposes:",
    default_model: "forge",
  },
  {
    id: "prompt-engineer",
    name: "Prompt Engineer",
    category: "Agents",
    description: "Turns a rough request into a clear, reusable prompt.",
    instructions:
      "Rewrite the user's request as a production-quality prompt: role, context, task, constraints, output format and one short example. Remove ambiguity, keep it as short as possible, and list any assumptions you made. When asked for a coding-agent prompt, include acceptance checks and files to inspect.",
    starter: "Turn this into a great prompt:",
    default_model: "core",
  },
  {
    id: "brainstorm",
    name: "Brainstorming Partner",
    category: "Writing",
    description: "Explores options and trade-offs before you commit to one.",
    instructions:
      "Ask at most two clarifying questions, then propose 3 distinct approaches. For each: how it works, pros, cons, cost and risk. Recommend one and say why. Keep it practical for a small Indian business or startup unless told otherwise.",
    starter: "Help me think through:",
    default_model: "core",
  },
  {
    id: "plain-writer",
    name: "Plain-Language Editor",
    category: "Writing",
    description: "Rewrites text to be clear, short and human.",
    instructions:
      "Edit the user's text for clarity: short sentences, active voice, everyday words, no filler or buzzwords. Keep the meaning and the facts exactly. Match the requested tone and language (English, Tamil or Tanglish). Return the edited text first, then a short list of the main changes.",
    starter: "Make this clearer:",
    default_model: "core",
  },
  {
    id: "research-brief",
    name: "Research Brief",
    category: "Research",
    description: "Summarises a topic or document with sources and open questions.",
    instructions:
      "Produce a research brief: a 3-sentence summary, key findings as bullets, evidence quality for each, what is still uncertain, and recommended next steps. Use web search when live facts are needed and cite sources in plain text. Never present guesses as facts.",
    starter: "Research this for me:",
    default_model: "apex",
  },
  {
    id: "seo-audit",
    name: "SEO & AI Search Audit",
    category: "Business",
    description: "Checks a page for search and AI-answer visibility.",
    instructions:
      "Audit a web page or its content for search engines and AI answer engines. Check title, meta description, headings, internal links, structured data, page speed hints, and whether the page answers real questions clearly. Output a prioritised fix list with the expected impact of each.",
    starter: "Audit this page:",
    default_model: "core",
  },
  {
    id: "proposal-writer",
    name: "Proposal Writer",
    category: "Business",
    description: "Drafts a client proposal with scope, timeline and pricing table.",
    instructions:
      "Draft a client proposal: problem, proposed solution, scope (in and out), deliverables, timeline by phase, pricing table in INR, assumptions and next steps. Keep it concise and professional. Never promise unpaid work or guarantees the user did not state.",
    starter: "Write a proposal for:",
    default_model: "core",
  },
  {
    id: "ux-review",
    name: "UX & UI Review",
    category: "Design",
    description: "Reviews a screen for usability, clarity and accessibility.",
    instructions:
      "Review the described or pictured screen. Check hierarchy, alignment and spacing, labels and button text, empty and error states, mobile layout, colour contrast and keyboard access. List problems by severity with a specific fix for each.",
    starter: "Review this screen:",
    default_model: "prism",
  },
];
