(() => {
	let isInitializing = false;

	const init = async () => {
		if (isInitializing) {
			return;
		}
		if (document.getElementById("ext-chat-root")) {
			return;
		}

		isInitializing = true;
		try {
			const htmlUrl = chrome.runtime.getURL("content.html");
			const response = await fetch(htmlUrl);
			const html = await response.text();
			document.body.insertAdjacentHTML("beforeend", html);
		} catch (error) {
			console.error("[Extension Chat] failed to load HTML", error);
			isInitializing = false;
			return;
		}

		const root = document.getElementById("ext-chat-root");
		if (!root) {
			console.error("[Extension Chat] root element missing");
			return;
		}

		const form = root.querySelector("#ext-chat-form");
		const input = root.querySelector("#ext-chat-input");
		const messages = root.querySelector("#ext-chat-messages");
		const toggleButton = root.querySelector("#ext-chat-toggle");

		if (!form || !input || !messages || !toggleButton) {
			console.error("[Extension Chat] form elements missing");
			isInitializing = false;
			return;
		}

		const setCollapsed = (isCollapsed) => {
			root.classList.toggle("ext-chat-collapsed", isCollapsed);
			toggleButton.textContent = isCollapsed ? "Show" : "Hide";
			toggleButton.setAttribute("aria-expanded", String(!isCollapsed));
		};

		const appendMessage = (text, variant) => {
			const item = document.createElement("div");
			item.className = `ext-chat-message ext-chat-message-${variant}`;
			item.textContent = text;
			messages.appendChild(item);
			messages.scrollTop = messages.scrollHeight;
		};

		const highlightButtons = (message) => {
			const normalized = message.trim().toLowerCase();
			if (!normalized) {
				return;
			}

			const matchedElements = new Set();
			const walker = document.createTreeWalker(
				document.body,
				NodeFilter.SHOW_TEXT,
				{
					acceptNode: (node) => {
						const text = node.nodeValue;
						if (!text || !text.trim()) {
							return NodeFilter.FILTER_REJECT;
						}
						return text.toLowerCase().includes(normalized)
							? NodeFilter.FILTER_ACCEPT
							: NodeFilter.FILTER_REJECT;
					}
				}
			);

			while (walker.nextNode()) {
				const element = walker.currentNode.parentElement;
				if (!element || element.closest("#ext-chat-root")) {
					continue;
				}
				const tag = element.tagName.toLowerCase();
				if (tag === "script" || tag === "style" || tag === "textarea") {
					continue;
				}
				matchedElements.add(element);
			}

			matchedElements.forEach((element) => {
				element.classList.add("ext-chat-highlight");
				setTimeout(() => {
					element.classList.remove("ext-chat-highlight");
				}, 20000); // TIME to highlight
			});

			console.log("[Extension Chat] highlighted matches:", matchedElements.size);
		};

		const highlightPhrases = (phrases, durationMs = 20000) => {
			const normalizedPhrases = phrases
				.map((phrase) => phrase.trim().replace(/\s+/g, " ").toLowerCase())
				.filter(Boolean);
			if (normalizedPhrases.length === 0) {
				return;
			}

			const isExactMatch = (text) => {
				const normalizedText = text
					.trim()
					.replace(/\s+/g, " ")
					.toLowerCase();
				return normalizedPhrases.includes(normalizedText);
			};

			const findClickableAncestor = (element) => {
				if (!element) {
					return null;
				}
				return element.closest(
					"button, a, [role='button'], input[type='button'], input[type='submit'], input[type='reset'], [onclick]"
				);
			};

			const matchedElements = new Set();
			const walker = document.createTreeWalker(
				document.body,
				NodeFilter.SHOW_TEXT,
				{
					acceptNode: (node) => {
						const text = node.nodeValue;
						if (!text || !text.trim()) {
							return NodeFilter.FILTER_REJECT;
						}
						return isExactMatch(text)
							? NodeFilter.FILTER_ACCEPT
							: NodeFilter.FILTER_REJECT;
					}
				}
			);

			while (walker.nextNode()) {
				const element = walker.currentNode.parentElement;
				if (!element || element.closest("#ext-chat-root")) {
					continue;
				}
				const tag = element.tagName.toLowerCase();
				if (tag === "script" || tag === "style" || tag === "textarea") {
					continue;
				}
				const clickable = findClickableAncestor(element);
				matchedElements.add(clickable ?? element);
			}

			matchedElements.forEach((element) => {
				element.classList.add("ext-chat-highlight");
				setTimeout(() => {
					element.classList.remove("ext-chat-highlight");
				}, durationMs);
			});

			console.log(
				"[Extension Chat] highlighted AI phrases:",
				matchedElements.size
			);
		};

		const extractBoldPhrases = (text) => {
			const phrases = [];
			const regex = /\*\*(.+?)\*\*/g;
			let match = null;
			while ((match = regex.exec(text)) !== null) {
				phrases.push(match[1]);
			}
			return phrases;
		};

		const getClickableLabels = (maxItems = 40, maxLabelLength = 80) => {
			const labels = [];
			const seen = new Set();
			const elements = document.querySelectorAll(
				"button, a, [role='button'], input[type='button'], input[type='submit'], input[type='reset'], .hwMenuListItemName"
			);
			elements.forEach((element) => {
				if (labels.length >= maxItems) {
					return;
				}
				const raw = element.tagName.toLowerCase() === "input"
					? element.value
					: element.textContent;
				const label = raw?.trim().replace(/\s+/g, " ") ?? "";
				if (!label) {
					return;
				}
				const trimmed = label.slice(0, maxLabelLength);
				const key = trimmed.toLowerCase();
				if (seen.has(key)) {
					return;
				}
				seen.add(key);
				labels.push(trimmed);
			});
			return labels;
		};

		form.addEventListener("submit", async (event) => {
			event.preventDefault();

			const message = input.value.trim();
			if (!message) return;

			input.value = "";
			appendMessage(message, "user");

			const clickableLabels = getClickableLabels();
			const prompt = [
				`Page URL: ${location.href}`,
				`Page Title: ${document.title}`,
				"Available clickable labels (use exact text, and bold it with ** **):",
				clickableLabels.length ? clickableLabels.join(" | ") : "(none)",
				`User Message: ${message}`
			].join("\n");
			console.log(prompt)
			chrome.runtime.sendMessage(
				{ type: "chatPrompt", prompt },
				(response) => {
					if (chrome.runtime.lastError) {
						console.error("[Extension Chat] sendMessage failed:", chrome.runtime.lastError.message);
						appendMessage("AI request failed.", "ai");
						return;
					}

					if (response?.error) {
						console.error("[Extension Chat] AI error:", response.error);
						appendMessage(`AI error: ${response.error}`, "ai");
						return;
					}

					const aiText = response?.text ?? "";
					console.log("[Extension Chat] AI response:", aiText);
					appendMessage(aiText || "(empty response)", "ai");
					const boldPhrases = extractBoldPhrases(aiText);
					highlightPhrases(boldPhrases);
				}
			);
		});		

		toggleButton.addEventListener("click", () => {
			const isCollapsed = root.classList.contains("ext-chat-collapsed");
			setCollapsed(!isCollapsed);
		});

		isInitializing = false;
	};

	const ensureChat = () => {
		if (!document.getElementById("ext-chat-root")) {
			void init();
		}
	};

	const startObserver = () => {
		const observer = new MutationObserver(() => {
			ensureChat();
		});
		observer.observe(document.body, { childList: true, subtree: true });
	};

	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", () => {
			void init();
			startObserver();
		});
	} else {
		void init();
		startObserver();
	}
})();