# apps/api/app/ai_core/local_brain.py

from __future__ import annotations
from dataclasses import dataclass
from typing import List

from ..schemas import ChatMessage


@dataclass
class LocalBrainConfig:
  name: str = "G-Intellect (local demo)"
  version: str = "0.1.0"


class LocalBrain:
  """
  Very small, rule-based 'brain' so G-Intellect can reply
  even when the cloud model (OpenAI) is unavailable or out of quota.
  """

  def __init__(self, config: LocalBrainConfig | None = None) -> None:
    self.config = config or LocalBrainConfig()

  def reply(self, messages: List[ChatMessage]) -> ChatMessage:
    if not messages:
      return ChatMessage(
        role="assistant",
        content="Hi, I'm G-Intellect. How can I help you today?"
      )

    last = messages[-1]
    text = (last.content or "").strip().lower()

    # Simple greeting detection
    if any(greet in text for greet in ["hello", "hi ", "hi,", "good morning", "good afternoon", "good evening"]):
      return ChatMessage(
        role="assistant",
        content=(
          "Hello! I'm G-Intellect running in local demo mode.\n"
          "My full AI brain (cloud model) is not being used right now, "
          "but the chat pipeline works and I can answer simple questions.\n\n"
          "What would you like to do?"
        ),
      )

    # Who are you?
    if "who are you" in text or "what are you" in text:
      return ChatMessage(
        role="assistant",
        content=(
          "I'm G-Intellect, the AI assistant you're building.\n"
          "In this local mode I have only basic abilities, "
          "but soon I'll connect to powerful models and tools: "
          "ELie search, data analysis, medical research, and more."
        ),
      )

    # Help / capabilities
    if "help" in text or "what can you do" in text:
      return ChatMessage(
        role="assistant",
        content=(
          "Right now in local mode I can:\n"
          "• Chat with you and echo your questions\n"
          "• Prove that the end-to-end chat pipeline is working\n\n"
          "Later, I'll also:\n"
          "• Use web search via ELie\n"
          "• Analyze your uploaded datasets\n"
          "• Assist with medical research (with strict safety rules).\n\n"
          "Ask me something and I'll do my best with the tools I have now."
        ),
      )

    # Default: echo style, but friendly
    return ChatMessage(
      role="assistant",
      content=(
        "You said:\n\n"
        f"{last.content}\n\n"
        "I'm still in local demo mode, but this shows your G-Intellect chat "
        "pipeline is working end-to-end."
      ),
    )
