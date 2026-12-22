import {cp,mkdir,rm} from "node:fs/promises";
await rm("dist",{recursive:true,force:true});await mkdir("dist");
for(const file of ["manifest.json","popup.html","panel.html","options.html","src","icons"])
 await cp(file,"dist/"+file,{recursive:true});
console.log("Load dist/ as an unpacked Chrome extension.");
