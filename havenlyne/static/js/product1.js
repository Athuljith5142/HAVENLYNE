document.addEventListener("DOMContentLoaded", function () {
    const thumbnails = document.querySelectorAll(".thumbnail");
    const mainImage = document.getElementById("mainImage");
    const productInfo = document.getElementById("productInfo");

    thumbnails.forEach((thumbnail) => {
        thumbnail.addEventListener("click", function () {
            thumbnails.forEach((item) => item.classList.remove("active"));
            thumbnail.classList.add("active");
            if (mainImage) {
                mainImage.src = thumbnail.dataset.image;
                mainImage.alt = thumbnail.querySelector("img")?.alt || mainImage.alt;
            }
        });
    });

    if (productInfo) {
        window.setTimeout(function () {
            productInfo.classList.add("loaded");
        }, 120);
    }
});
