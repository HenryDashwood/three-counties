import("./app.js").catch((error) => {
  console.error(error);
  const message = document.createElement("p");
  message.textContent =
    "The cave map could not load. Please reload the page and check that WebGL is available.";
  document.querySelector("header").replaceChildren(message);
});
