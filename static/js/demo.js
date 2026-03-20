document.addEventListener("DOMContentLoaded", function () {
  // your code here
  const demoData = {
    input_text_chunks: [
      { chunk_id: 0, text: "Summarize the conversation." },
      { chunk_id: 1, text: "<TURN>" },
      { chunk_id: 2, text: "I have most enjoyed painting poor, delicate children." },
      { chunk_id: 3, text: "I didn't know whether that will interest anyone.\"" },
      { chunk_id: 4, text: "- Helene Schjerfbeck (1862-1946)." },
      { chunk_id: 5, text: "The Convalescent (1888) is her most famous example of this." },
      { chunk_id: 6, text: "It shows the girl getting her energy back." },
      { chunk_id: 7, text: "<TURN>" },
      { chunk_id: 8, text: "Thank you for sharing this." },
      { chunk_id: 9, text: "'The Wounded Angel' is my favourite painting in AteneumMuseum" },
      { chunk_id: 10, text: "<TURN>" },
      { chunk_id: 11, text: "That's a very nice indeed!" }
    ],

    input_images: [
      {
        chunk_id: 0,
        src: "images/demo/-288980723939800020.jpg",
        boxes: [
          { id: "painting", x: 58, y: 20, w: 28, h: 52 }
        ]
      },
      {
        chunk_id: 1,
        src: "images/demo/8846049217870534914.jpg",
        boxes: [
          { id: "convalescent", x: 36, y: 18, w: 24, h: 58 }
        ]
      },
      {
        chunk_id: 2,
        src: "images/demo/-4402135406098345009.jpg",
        boxes: [
          { id: "wounded-angel", x: 28, y: 16, w: 42, h: 62 }
        ]
      }
    ],

    attribution: {
      gen_chunks: [
        "The conversation is about paintings.",
        "The first painting is The Convalescent by Helene Schjerfbeck.",
        "The second painting is The Wounded Angel by Hugo Simberg."
      ],
      per_chunk_attribution: [
        {
          chunk_id: 0,
          text_sources_curated: [0],
          image_sources_curated: [1]
        },
        {
          chunk_id: 1,
          text_sources_curated: [4, 5],
          image_sources_curated: [1]
        },
        {
          chunk_id: 2,
          text_sources_curated: [9],
          image_sources_curated: [2]
        }
      ]
    }
  };

  const textPanel = document.getElementById("input-text-panel");
  const imagePanel = document.getElementById("input-image-panel");
  const generationPanel = document.getElementById("generation-panel");

  function renderTextChunks() {
    demoData.input_text_chunks.forEach(chunk => {
      const span = document.createElement("span");
      span.className = "input-text-chunk";
      span.dataset.chunkId = chunk.chunk_id;
      span.textContent = chunk.text;
      textPanel.appendChild(span);
    });
  }

  function renderImages() {
    demoData.input_images.forEach(image => {
      const card = document.createElement("div");
      card.className = "image-card";
      card.dataset.chunkId = image.chunk_id;

      const img = document.createElement("img");
      img.src = image.src;
      img.alt = `input image ${image.chunk_id}`;

      const overlay = document.createElement("div");
      overlay.className = "image-overlay";

      image.boxes.forEach(box => {
        const boxEl = document.createElement("div");
        boxEl.className = "image-highlight-box";
        boxEl.style.left = `${box.x}%`;
        boxEl.style.top = `${box.y}%`;
        boxEl.style.width = `${box.w}%`;
        boxEl.style.height = `${box.h}%`;
        overlay.appendChild(boxEl);
      });

      card.appendChild(img);
      card.appendChild(overlay);
      imagePanel.appendChild(card);
    });
  }

  function renderGeneration() {
    demoData.attribution.gen_chunks.forEach((text, idx) => {
      const div = document.createElement("div");
      div.className = "gen-chunk";
      div.dataset.chunkId = idx;
      div.textContent = text;

      div.addEventListener("mouseenter", () => activateAttribution(idx));
      div.addEventListener("mouseleave", () => clearAttribution());

      generationPanel.appendChild(div);
    });
  }

  function activateAttribution(genChunkId) {
    const attr = demoData.attribution.per_chunk_attribution.find(
      x => x.chunk_id === genChunkId
    );
    if (!attr) return;

    const activeTextIds = new Set(attr.text_sources_curated);
    const activeImageIds = new Set(attr.image_sources_curated);

    document.querySelectorAll(".gen-chunk").forEach(el => {
      el.classList.toggle("active", Number(el.dataset.chunkId) === genChunkId);
    });

    document.querySelectorAll(".input-text-chunk").forEach(el => {
      const id = Number(el.dataset.chunkId);
      el.classList.toggle("active", activeTextIds.has(id));
      el.classList.toggle("dimmed", !activeTextIds.has(id));
    });

    document.querySelectorAll(".image-card").forEach(el => {
      const id = Number(el.dataset.chunkId);
      const isActive = activeImageIds.has(id);
      el.classList.toggle("active", isActive);
      el.classList.toggle("dimmed", !isActive);

      el.querySelectorAll(".image-highlight-box").forEach(box => {
        box.classList.toggle("visible", isActive);
      });
    });
  }

  function clearAttribution() {
    document.querySelectorAll(".gen-chunk").forEach(el => {
      el.classList.remove("active");
    });

    document.querySelectorAll(".input-text-chunk").forEach(el => {
      el.classList.remove("active", "dimmed");
    });

    document.querySelectorAll(".image-card").forEach(el => {
      el.classList.remove("active", "dimmed");
      el.querySelectorAll(".image-highlight-box").forEach(box => {
        box.classList.remove("visible");
      });
    });
  }

  renderTextChunks();
  renderImages();
  renderGeneration();
});

