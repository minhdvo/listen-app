const STORAGE_KEY = "yt-music-library-v1";
const starterSongs = [];
let songs = loadSongs();
let currentIndex = -1;
let player = null;
let playerReady = false;

const $ = (s) => document.querySelector(s);
const list = $("#songList");

function loadSongs(){ try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || starterSongs; } catch { return starterSongs; } }
function saveSongs(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(songs)); }
function extractVideoId(value){
  try {
    const u = new URL(value.trim());
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (u.hostname === "youtu.be") return u.pathname.slice(1).split("/")[0] || null;
    if (["youtube.com","www.youtube.com","m.youtube.com","music.youtube.com"].includes(u.hostname)) {
      if (u.pathname === "/watch") return u.searchParams.get("v");
      const match = u.pathname.match(/^\/(?:embed|shorts|live)\/([^/?]+)/);
      return match ? match[1] : null;
    }
  } catch {}
  return null;
}
function escapeHtml(text){ const d=document.createElement("div"); d.textContent=text; return d.innerHTML.replace(/"/g,"&quot;"); }
function render(){
  const q = $("#search").value.trim().toLowerCase();
  const visible = songs.map((song,index)=>({...song,index})).filter(s=>s.name.toLowerCase().includes(q));
  $("#songCount").textContent = `${songs.length} song${songs.length===1?"":"s"}`;
  list.innerHTML = visible.length ? visible.map(s=>`<div class="song ${s.index===currentIndex?"active":""}" data-index="${s.index}"><button class="song-main" data-action="play" style="display:contents"><span class="song-icon">♫</span><span><span class="song-name">${escapeHtml(s.name)}</span><span class="song-url">${escapeHtml(s.url)}</span></span></button><button class="delete" data-action="delete" aria-label="Delete ${escapeHtml(s.name)}">Delete</button></div>`).join("") : `<div class="empty">${songs.length ? "No matching songs." : "Your library is empty. Add a YouTube song link to begin."}</div>`;
}
function selectSong(index, autoplay=true){
  if (!songs[index]) return;
  currentIndex=index; const song=songs[index]; const id=extractVideoId(song.url);
  $("#nowTitle").textContent=song.name; $("#youtubeLink").href=song.url; $("#youtubeLink").classList.remove("hidden");
  render();
  if (!playerReady){ $("#playerStatus").textContent="Player is still loading. Try again in a moment."; return; }
  if (autoplay) player.loadVideoById(id); else player.cueVideoById(id);
}
window.onYouTubeIframeAPIReady = function(){
  player = new YT.Player("player", {height:"200",width:"356",videoId:"",playerVars:{playsinline:1,rel:0},events:{
    onReady(e){playerReady=true;e.target.setVolume(Number($("#volume").value));$("#playerStatus").textContent="Ready";},
    onStateChange(e){
      if (e.data===YT.PlayerState.PLAYING){$("#playPause").textContent="❚❚";$("#playerStatus").textContent="Playing";}
      if (e.data===YT.PlayerState.PAUSED){$("#playPause").textContent="▶";$("#playerStatus").textContent="Paused";}
      if (e.data===YT.PlayerState.ENDED) playRelative(1);
    },
    onError(){ $("#playerStatus").textContent="This video cannot be played here. Try another YouTube link."; }
  }});
};
function playRelative(step){ if(!songs.length)return; selectSong((currentIndex+step+songs.length)%songs.length,true); }
$("#openAdd").addEventListener("click",()=>$("#addPanel").classList.remove("hidden"));
$("#cancelAdd").addEventListener("click",()=>{$("#addPanel").classList.add("hidden");$("#songForm").reset();$("#formMessage").textContent="";});
$("#songForm").addEventListener("submit",e=>{e.preventDefault();const name=$("#songName").value.trim();const url=$("#songUrl").value.trim();const id=extractVideoId(url);if(!name||!id){$("#formMessage").textContent="Enter a name and a valid YouTube, youtu.be, Shorts, or Music URL.";return;}songs.push({name,url});saveSongs();render();e.target.reset();$("#formMessage").textContent="Song saved.";setTimeout(()=>$("#addPanel").classList.add("hidden"),500);});
$("#search").addEventListener("input",render);
$("#importSongs").addEventListener("change",async e=>{
  const file=e.target.files[0];
  if(!file)return;
  const message=$("#libraryMessage");
  try {
    const imported=JSON.parse(await file.text());
    if(!Array.isArray(imported)||!imported.every(song=>song&&typeof song.name==="string"&&song.name.trim()&&typeof song.url==="string"&&extractVideoId(song.url))){
      throw new Error("Expected an array of songs with a name and a valid YouTube URL.");
    }
    const urls=new Set(songs.map(song=>song.url));
    const additions=imported.filter(song=>{if(urls.has(song.url))return false;urls.add(song.url);return true;});
    const updated=songs.concat(additions);
    localStorage.setItem(STORAGE_KEY,JSON.stringify(updated));
    songs=updated;
    render();
    message.textContent=`Imported ${additions.length} song${additions.length===1?"":"s"}; existing URLs were skipped.`;
  } catch(error) {
    message.textContent=`Could not import JSON: ${error.message}`;
  } finally {
    e.target.value="";
  }
});
$("#exportSongs").addEventListener("click",()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(songs,null,2)+"\n"],{type:"application/json"}));
  const link=document.createElement("a");
  link.href=url;link.download="songs.json";link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  $("#libraryMessage").textContent="Download started: songs.json.";
});
list.addEventListener("click",e=>{const row=e.target.closest(".song");if(!row)return;const index=Number(row.dataset.index);if(e.target.closest('[data-action="delete"]')){const deletingCurrent=index===currentIndex;songs.splice(index,1);if(deletingCurrent){player?.stopVideo();currentIndex=-1;$("#nowTitle").textContent="Choose a song";$("#youtubeLink").classList.add("hidden");}else if(index<currentIndex)currentIndex--;saveSongs();render();}else selectSong(index,true);});
$("#playPause").addEventListener("click",()=>{if(!songs.length)return;if(currentIndex<0){selectSong(0,true);return;}if(!playerReady)return;player.getPlayerState()===YT.PlayerState.PLAYING?player.pauseVideo():player.playVideo();});
$("#prev").addEventListener("click",()=>playRelative(-1));
$("#next").addEventListener("click",()=>playRelative(1));
$("#volume").addEventListener("input",e=>{if(playerReady)player.setVolume(Number(e.target.value));});
render();
