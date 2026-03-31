import re
import os

path = "src/data/threats.js"
with open(path, "r") as f:
    content = f.read()

# Default mapping of ID prefix to typical STRIDE characteristics
# or specific ID mapping
mappings = {
    "ASI01": '["S", "T", "E"]', # Agent Goal Hijacking (Spoofing, Tampering, Elevation)
    "ASI02": '["E", "T"]',      # Tool Misuse (Elevation, Tampering)
    "ASI03": '["S", "E", "I"]', # Identity & Privilege Abuse (Spoofing, Elevation, Info Disclosure)
    "ASI04": '["T", "D"]',      # Supply Chain (Tampering, DoS)
    "ASI05": '["T", "I"]',      # Context Poisoning (Tampering)
    "ASI06": '["I", "R"]',      # Sensitive Data (Info Disclosure, Repudiation)
    "ASI07": '["D", "R"]',      # Denial of Service (DoS, Repudiation)
    "ASI08": '["I", "E"]',      # Model Theft (Info Disclosure, Elevation)
    "ASI09": '["T", "S"]',      # Misinformation (Tampering, Spoofing)
    "ASI10": '["R", "E"]',      # Lack of Traceability (Repudiation, Elevation)

    "LLM01": '["T", "E"]',      # Prompt injection (Tampering, Elevation)
    "LLM02": '["I"]',           # Insecure Out (Info, Tampering)
    "LLM03": '["T"]',           # Training Data Poisoning
    "LLM04": '["D", "E"]',      # DoS (Denial)
    "LLM05": '["T", "E"]',      # Supply Chain
    "LLM06": '["I"]',           # Sensitive Info
    "LLM07": '["S", "T"]',      # Insecure Plugin
    "LLM08": '["E", "I"]',      # Excessive Agency
    "LLM09": '["T"]',           # Overreliance
    "LLM10": '["I", "R"]',      # Model Theft

    "MCP01": '["E", "I", "T"]', # Vault access
    "MCP02": '["S", "E"]',      # Scope
    "MCP03": '["S", "T"]',      # Shadow servers
    "MCP04": '["T", "E"]',      # Prompt injection in MCP
    "MCP05": '["S"]',           # Typosquatting
    "MCP06": '["E", "T"]',      # Excessive scopes
    "MCP07": '["E", "S"]',      # Confused deputy

    "GOV01": '["R"]',           # Missing map
    "GOV02": '["R"]',           # Missing measure
    "GOV03": '["R"]',           # Missing manage
    "GOV04": '["R"]',           # Missing govern
}

def replacer(match):
    full_str = match.group(0)
    id_match = re.search(r'id:\s*"([^"]+)"', full_str)
    if not id_match:
        return full_str
    
    tid = id_match.group(1)
    
    # Get STRIDE mapping or default to random generic
    s_map = mappings.get(tid, '["T", "I"]')
    
    return re.sub(r'(atlas:\s*\[.*?\])(,?)\s*', r'\1\2\n    stride: ' + s_map + ',', full_str, count=1)

new_content = re.sub(r'\{\s*id:\s*"[A-Z0-9]+".*?\n\s+mitigations:', replacer, content, flags=re.DOTALL)

with open(path, "w") as f:
    f.write(new_content)
    
print("Injected STRIDE effectively!")
