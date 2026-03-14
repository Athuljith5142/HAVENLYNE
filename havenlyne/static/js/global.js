document.addEventListener("DOMContentLoaded", () => {
  document.body.classList.add("has-site-header");

  const header = document.querySelector("[data-site-header]");
  const navToggle = document.querySelector("[data-nav-toggle]");
  const accountMenus = document.querySelectorAll("[data-account-menu]");
  const cartCounters = document.querySelectorAll("[data-cart-count]");
  const cartToggle = document.getElementById("cartToggle");
  const inlineCartPanel = document.querySelector(".cart-sidebar, .cartTab");

  const syncHeaderState = () => {
    if (!header) {
      return;
    }

    header.classList.toggle("is-scrolled", window.scrollY > 12);
  };

  const updateCartCount = () => {
    let cart = [];

    try {
      cart = JSON.parse(localStorage.getItem("cart")) || [];
    } catch (error) {
      cart = [];
    }

    const total = cart.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
    cartCounters.forEach((counter) => {
      counter.textContent = String(total);
    });
  };

  const getCookie = (name) => {
    const cookieString = document.cookie || "";
    const cookies = cookieString.split(";");
    for (const rawCookie of cookies) {
      const cookie = rawCookie.trim();
      if (cookie.startsWith(name + "=")) {
        return decodeURIComponent(cookie.substring(name.length + 1));
      }
    }
    return null;
  };

  syncHeaderState();
  updateCartCount();

  window.addEventListener("scroll", syncHeaderState, { passive: true });
  window.addEventListener("storage", (event) => {
    if (event.key === "cart") {
      updateCartCount();
    }
  });

  if (navToggle && header) {
    navToggle.addEventListener("click", () => {
      const isOpen = navToggle.getAttribute("aria-expanded") === "true";
      navToggle.setAttribute("aria-expanded", String(!isOpen));
      header.classList.toggle("is-nav-open", !isOpen);
    });
  }

  if (cartToggle && !inlineCartPanel) {
    cartToggle.addEventListener("click", () => {
      window.location.href = "/cart/";
    });
  }

  accountMenus.forEach((menu) => {
    const trigger = menu.querySelector("[data-account-trigger]");
    if (!trigger) {
      return;
    }

    trigger.addEventListener("click", (event) => {
      event.stopPropagation();
      const shouldOpen = !menu.classList.contains("is-open");

      accountMenus.forEach((item) => {
        item.classList.remove("is-open");
        const itemTrigger = item.querySelector("[data-account-trigger]");
        if (itemTrigger) {
          itemTrigger.setAttribute("aria-expanded", "false");
        }
      });

      menu.classList.toggle("is-open", shouldOpen);
      trigger.setAttribute("aria-expanded", String(shouldOpen));
    });
  });

  document.addEventListener("click", (event) => {
    accountMenus.forEach((menu) => {
      if (!menu.contains(event.target)) {
        menu.classList.remove("is-open");
        const trigger = menu.querySelector("[data-account-trigger]");
        if (trigger) {
          trigger.setAttribute("aria-expanded", "false");
        }
      }
    });

    if (header && navToggle && !header.contains(event.target)) {
      header.classList.remove("is-nav-open");
      navToggle.setAttribute("aria-expanded", "false");
    }
  });

  document.querySelectorAll("[data-add-to-cart-form]").forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const submitButton = form.querySelector("[type='submit']");
      const originalLabel = submitButton ? submitButton.textContent : "";

      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "Adding...";
      }

      try {
        const response = await fetch(form.action, {
          method: "POST",
          headers: {
            "X-CSRFToken": getCookie("csrftoken"),
            "X-Requested-With": "XMLHttpRequest",
          },
          body: new FormData(form),
        });

        const payload = await response.json();
        if (payload.status === "success") {
          if (Array.isArray(payload.items)) {
            localStorage.setItem("cart", JSON.stringify(payload.items));
          }
          cartCounters.forEach((counter) => {
            counter.textContent = String(payload.cart_count || 0);
          });
          if (submitButton) {
            submitButton.textContent = "Added";
          }
        }
      } catch (error) {
        if (submitButton) {
          submitButton.textContent = "Try Again";
        }
      } finally {
        window.setTimeout(() => {
          if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent = originalLabel || "Add to Cart";
          }
        }, 900);
      }
    });
  });

  window.HavenlyneUI = {
    updateCartCount,
  };
});
