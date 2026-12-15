const fs = require("fs"),
  read = (f) => fs.readFileSync(__dirname + "/" + f, "utf8");
let three = read("node_modules/three/build/three.module.min.js").replace(
  /export\{([^}]+)\};/,
  (_, x) =>
    "return {" +
    x
      .split(",")
      .map((v) => v.split(" as ").reverse().join(":"))
      .join(",") +
    "};",
);
let js = "const T=(()=>{" + three + "})();\n" + ["world.js", "ui.js"].map(read).join("\n");
fs.mkdirSync(__dirname + "/../docs/islands",{recursive:true});
fs.writeFileSync(
  __dirname + "/../docs/islands/index.html",
  read("page.html").replace(/<\/body>\s*<\/html>\s*$/, "") +
    "\n<!-- Three.js\n" +
    read("node_modules/three/LICENSE") +
    "-->\n<script>\n" +
    js.replaceAll("</script>", "<\\/script>") +
    "\n</script></body></html>",
);

