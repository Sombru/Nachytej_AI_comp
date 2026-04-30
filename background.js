const API_URLS = [
	"https://api.featherless.ai/v1/chat/completions"
];
const API_KEY = import.meta.env.VITE_API_KEY || "";

const system_propmt = "you are an assistan that helps non nech savy teachers to navigate educational pages.\
You will be given current page as a context to help navigate.\
Any text you bold will be highlighted on the page, use it to help teachers navigate"
// Qwen/Qwen3-0.6B

const runtime = typeof browser !== "undefined" ? browser : chrome;

const postJson = async (url, body) => {
	const response = await fetch(url, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			"Authorization": `Bearer ${API_KEY}`
		},
		body: JSON.stringify(body)
	});

	return response;
};

const query = async (prompt) => {
	if (!API_KEY) {
		throw new Error("Missing API key. Set API_KEY in background.js.");
	}

	const modelPayload = {
		model: "Qwen/Qwen3-0.6B",
		messages: [
			{ role: "system", content: system_propmt },
			{ role: "user", content: prompt }
		],
		// max_tokens: 20
	};

	let lastError = "";

	for (const url of API_URLS) {
		const modelResponse = await postJson(url, modelPayload);
		if (!modelResponse.ok) {
			const text = await modelResponse.text();
			lastError = `API error ${modelResponse.status} (${modelResponse.url}): ${text}`;
			if (modelResponse.status === 404) {
				continue;
			}
			throw new Error(lastError);
		}

		const data = await modelResponse.json();
		if (data?.error || data?.message) {
			lastError = `API error ${modelResponse.status} (${modelResponse.url}): ${data.error || data.message}`;
			continue;
		}
		const content = data?.choices?.[0]?.message?.content ?? "";
		if (content) {
			return content;
		}
		lastError = `API error ${modelResponse.status} (${modelResponse.url}): Empty response`;
	}

	throw new Error(lastError || "API error: No available endpoint");
};

runtime.runtime.onMessage.addListener((message) => {
	if (!message || message.type !== "chatPrompt") {
		return undefined;
	}

	return query(message.prompt)
		.then((text) => ({ text }))
		.catch((error) => ({ error: error.message }));
});