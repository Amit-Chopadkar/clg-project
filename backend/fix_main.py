"""Fix corrupted generate_smart_reply in main.py"""
with open('main.py', 'r', encoding='utf-8') as f:
    content = f.read()

# The correct closing + stress block
CORRECT_BLOCK = '''    if intent == "closing":
        return {
            "reply": (
                "Thank you for reaching out! Remember, you can come back anytime you need support.\\n\\n"
                "If you ever feel like you need to talk to a real person, just say \\'talk to someone\\' "
                "and I\\'ll set up a chat, voice, or video call with your counsellor.\\n\\n"
                "Take care of yourself. You\\'ve got this!"
            ),
            "actions": [],
            "show_schedule": False,
        }

    if intent == "stress":
        return {
            "reply": (
                "I can completely understand why you\\'re feeling stressed. Academic pressure, exams, "
                "and keeping up with grades can feel like a heavy burden.\\n\\n"
                "First, take a deep breath. You are not alone in feeling this way. It\\'s completely "
                "normal to feel overwhelmed.\\n\\n"
                "Here are a few things you can do right now:\\n"
                "1. Break it down: Divide your syllabus into small, manageable daily tasks\\n"
                "2. Peer mentoring: Connect with seniors who\\'ve cleared these subjects\\n"
                "3. Rest matters: A 20-minute break every 90 minutes improves retention\\n\\n"
                "If the stress feels too heavy to handle alone, your counsellor is here to help. "
                "Just say \\'talk to someone\\' or click the button below to book a private session."
            ),
            "actions": [{"type": "offer_schedule", "label": "Talk to a Counsellor"}],
            "show_schedule": False,
        }

'''

# Find the start (closing intent) and end (financial intent) of the corrupted block
start_marker = '    if intent == "closing":'
end_marker = '    if intent == "financial":'

start_idx = content.find(start_marker)
end_idx = content.find(end_marker, start_idx)

if start_idx == -1:
    print("ERROR: Could not find closing intent marker")
elif end_idx == -1:
    print("ERROR: Could not find financial intent marker")
else:
    corrupted = content[start_idx:end_idx]
    print(f"Found corrupted block from {start_idx} to {end_idx}")
    print(f"Corrupted block length: {len(corrupted)} chars")
    print("Replacing...")
    
    new_content = content[:start_idx] + CORRECT_BLOCK + content[end_idx:]
    
    # Also remove duplicate/orphan session block that appears between closing and financial
    # Check there's no orphan "if intent == session" between closing and financial
    
    with open('main.py', 'w', encoding='utf-8') as f:
        f.write(new_content)
    
    print("Done! File written successfully.")
    print(f"New file length: {len(new_content)} chars")
