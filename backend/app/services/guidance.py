SCENARIOS = {
    "salary": {
        "category": "Labour rights",
        "explanation": "Unpaid wages may involve workplace and wage rules. The right process depends on the work, location and applicable law.",
        "next_steps": ["Gather work and payment records.", "Ask for the unpaid amount and expected date in writing.", "Contact the state labour department or legal services authority."],
        "documents": ["Relevant messages and letters", "Proof of work, dates and payments", "A short timeline in your own words"],
        "resource": {"title": "India Code — Code on Wages, 2019", "url": "https://www.indiacode.nic.in/indiacode/handle/123456789/15793?view_type=browse"},
        "professional_help": "Seek help promptly if a deadline, termination or significant unpaid amount is involved."
    },
    "product": {
        "category": "Consumer rights",
        "explanation": "A product or service dispute may be covered by consumer protection processes. Your proof of purchase and communications can help clarify options.",
        "next_steps": ["Save the receipt, order details, photos and warranty.", "Write to the seller describing the issue and the resolution you seek.", "Check the National Consumer Helpline for grievance options."],
        "documents": ["Invoice or order record", "Product photographs and warranty", "Copies of messages with the seller"],
        "resource": {"title": "National Consumer Helpline", "url": "https://consumerhelpline.gov.in/"},
        "professional_help": "Consider professional guidance if you face a significant loss, complex dispute or formal notice."
    },
    "aid": {
        "category": "Legal aid and notices",
        "explanation": "Legal Services Authorities can provide free legal assistance to people eligible under the law. A legal notice may include dates or steps that need prompt attention.",
        "next_steps": ["Note any deadlines, dates or hearing details on the notice.", "Keep the complete notice and any delivery information.", "Contact your District Legal Services Authority or a qualified advocate promptly."],
        "documents": ["The complete notice and envelope or delivery details", "Related contracts and correspondence", "A dated summary of what happened"],
        "resource": {"title": "NALSA — Legal Aid FAQs", "url": "https://nalsa.gov.in/faqs/"},
        "professional_help": "Seek help promptly when a notice gives a deadline, hearing date or request for a formal response."
    }
}

def build_guidance(scenario: str, answers: dict) -> dict:
    item = SCENARIOS[scenario]
    state = answers.get("location", "")
    resources = [item["resource"]]
    if scenario == "aid" or state == "Karnataka":
        resources.append({"title": "Karnataka State Legal Services Authority", "url": "https://karnataka.nalsa.gov.in/"})
        resources.append({"title": "Karnataka DLSA directory", "url": "https://karnataka.nalsa.gov.in/district-legal-services-authority/"})
    result = {"category": item["category"], "explanation": item["explanation"], "next_steps": item["next_steps"], "documents": item["documents"], "resources": resources, "professional_help": item["professional_help"], "source_note": "General starting points only. Rules and procedures can depend on the facts and may change; verify with official sources. This guidance does not determine an outcome or confirm eligibility."}
    from app.services.gemini import simplify_guidance
    simplified = simplify_guidance(result)
    if simplified:
        result["explanation"] = simplified
        result["source_note"] += " The explanation wording was simplified with AI; verify the details using the official sources below."
    result["ai_assisted"] = simplified is not None
    return result
