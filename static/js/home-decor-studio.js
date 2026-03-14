const uploadBox = document.getElementById("uploadBox");
const fileInput = document.getElementById("fileInput");
const clearBtn = document.getElementById("clearBtn");
const analyzeBtn = document.getElementById("analyzeBtn");
const recommendationsDiv = document.getElementById("recommendations");
const previewImg = document.getElementById("previewImg");
const uploadText = document.getElementById("uploadText");

let uploadedImageBase64 = null;
const predefinedProducts = [
    { name: "Magnetic Levitating Planters", tags: "Gadget, Modern", Image: STATIC_URL + "images/MagneticLevitatingPlanters.webp" },
    { name: "Modular Touch LED Wall Lights", tags: "Lighting, Modern", Image: STATIC_URL + "images/ModularTouchLEDWallLights.webp" },
    { name: "Foldable Multi-Use Furniture", tags: "Furniture, Space-Saving", Image: STATIC_URL + "images/FoldableMulti-UseFurniture.webp" },
    { name: "3-in-1 Wireless Charging Desk Organizer", tags: "Gadget, Office", Image: STATIC_URL + "images/3-in-1WirelessChargingDeskOrganizer.webp" },
    { name: "Luxury Weighted Blanket with Cooling Fabric", tags: "Textile, Cozy", Image: STATIC_URL + "images/LuxuryWeightedBlanket.webp" },
    { name: "Hidden Storage Wall Art", tags: "Art, Storage", Image: STATIC_URL + "images/hiddenstorage.webp" }
];
const apiKey = "AIzaSyBGW4MGpANnrv52ujbmAElDRA6zkHHJLk8";

const preferredModels = [
    "gemini-2.5-flash", 
    "gemini-2.5-flash-lite", 
    "gemini-2.5-pro", 
    "gemini-pro-latest"
];  

async function fetchWithBackoff(url, options, retries = 0, modelIndex = 0) {
    try {
        const response = await fetch(url, options);
        if (!response.ok) {
            if (response.status === 429) {
                if (retries < 5) {
                    const delay = Math.pow(2, retries) * 1000;
                    console.warn(`429 rate limit. Retrying in ${delay / 1000}s...`);
                    await new Promise(res => setTimeout(res, delay));
                    return fetchWithBackoff(url, options, retries + 1, modelIndex);
                }
                if (modelIndex + 1 < preferredModels.length) {
                    console.warn(`Switching to fallback model: ${preferredModels[modelIndex + 1]}`);
                    const newModel = preferredModels[modelIndex + 1];
                    const newUrl = url.replace(/models\/[^:]+/, `models/${newModel}`);
                    return fetchWithBackoff(newUrl, options, 0, modelIndex + 1);
                }
            }
            const errorBody = await response.json().catch(() => ({}));
            console.error("API Error Response:", errorBody);
            throw new Error(`API error: ${response.statusText}`);
        }
        return response.json();
    } catch (error) {
        console.error("Fetch failed:", error);
        throw error;
    }
}

async function getAvailableModel() {
    try {
        const listUrl = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
        const modelsResp = await fetchWithBackoff(listUrl, { method: "GET" }, 0);
        const models = modelsResp.models || [];
        console.log("Available models:", models.map(m => m.name));

        for (const pref of preferredModels) {
            const match = models.find(m => m.name.includes(pref));
            if (match) return match.name.replace("models/", "");
        }
        const geminiModel = models.find(m => m.name.includes("gemini"));
        if (geminiModel) return geminiModel.name.replace("models/", "");

        throw new Error("No Gemini model available for this project.");
    } catch (err) {
        console.error("Failed to fetch models:", err);
        throw err;
    }
}

function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result.split(",")[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

uploadBox.addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", async (event) => {
    const file = event.target.files[0];
    if (file) {
        uploadedImageBase64 = await fileToBase64(file);
        previewImg.src = URL.createObjectURL(file);
        previewImg.classList.remove("hidden");
        uploadText.classList.add("hidden");
        clearBtn.classList.remove("hidden");
        analyzeBtn.disabled = false;
    }
});

clearBtn.addEventListener("click", () => {
    uploadedImageBase64 = null;
    fileInput.value = "";
    previewImg.src = "";
    previewImg.classList.add("hidden");
    uploadText.classList.remove("hidden");
    clearBtn.classList.add("hidden");
    analyzeBtn.disabled = true;
    recommendationsDiv.innerHTML = "";
});

analyzeBtn.addEventListener("click", async () => {
    if (!uploadedImageBase64) return alert("Please upload an image first.");

    analyzeBtn.disabled = true;
    recommendationsDiv.innerHTML = "<p class='loading'>Analyzing image...</p>";

    try {
        const model = await getAvailableModel();
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
        const productList = predefinedProducts.map(p => p.name).join(", ");

        const body = {
            contents: [{
                parts: [
                    { 
                        text: `Based on the style and color palette of the room in the image, recommend four different items from this list: ${productList}. 
                        Do not explain your choices. Just respond with a comma-separated list of the three item names.` 
                    },
                    {
                        inline_data: {
                            mime_type: "image/jpeg",
                            data: uploadedImageBase64
                        }
                    }
                ]
            }]
        };

        const result = await fetchWithBackoff(apiUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        });

        const candidates = result?.candidates?.[0]?.content?.parts?.[0]?.text;

        if (candidates) {
            const recommendedNames = candidates
                .split(/,|\n/)
                .map(name => name.trim())
                .filter(name => name);

            const recommendedItems = predefinedProducts.filter(p =>
                recommendedNames.some(r => p.name.toLowerCase().includes(r.toLowerCase()))
            );

            recommendationsDiv.innerHTML = recommendedItems.length
                ? recommendedItems.map(item => `
                    <div class="recommend-item">
                        <img src="${item.Image}" alt="${item.name}" class="recommend-img" />
                        <p>${item.name}</p>
                    </div>
                `).join("")
                : "<p>No matching products found in predefined list.</p>";
        } else {
            recommendationsDiv.innerHTML = "<p>No recommendations found.</p>";
        }

    } catch (error) {
        console.error("Analysis failed:", error);
        recommendationsDiv.innerHTML = "<p class='error'>Failed to analyze image. Please try again later.</p>";
    } finally {
        analyzeBtn.disabled = false;
    }
});

