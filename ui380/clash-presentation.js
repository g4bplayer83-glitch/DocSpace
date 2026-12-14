(() => {
  'use strict';
  const vertex = 'attribute vec2 p; varying vec2 uv; void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const fragment = `
    precision mediump float;
    varying vec2 uv;
    uniform float time, level, age, row, kind;
    void main(){
      float phase=level*.19;
      vec3 color=.55+.4*cos(phase+vec3(0.,2.,4.));
      float edge=pow(abs(uv.x-.5)*2.,6.);
      float light=.015+edge*(.035+.018*sin(time*1.7+uv.y*12.));
      float distanceFromRow=abs((1.-uv.y)-row);
      float wave=exp(-30.*abs(distanceFromRow-age*.55)) * max(0.,1.-age);
      light+=wave*(kind==1.? .21:.09);
      gl_FragColor=vec4(color,light);
    }`;
  function shader(canvas) {
    const gl = canvas.getContext('webgl', {antialias:false, premultipliedAlpha:false});
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const stage = gl.createShader(type);
      gl.shaderSource(stage,source);
      gl.compileShader(stage);
      if (!gl.getShaderParameter(stage,gl.COMPILE_STATUS)) return null;
      gl.attachShader(program,stage);
      gl.deleteShader(stage);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const position=gl.getAttribLocation(program,'p');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
    const uniforms=['time','level','age','row','kind'].map(name=>gl.getUniformLocation(program,name));
    return (now,level,pulse) => {
      if(gl.isContextLost())return;
      const values=[(now%60000)/1000,level,pulse?Math.min(1,(now-pulse.at)/650):1,pulse?.row??.5,pulse?.kind??0];
      values.forEach((value,index)=>gl.uniform1f(uniforms[index],value));
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.drawArrays(gl.TRIANGLES,0,3);
    };
  }

  function capture(state) {
    const board=state.board.map(row=>row.map(cell=>cell||'.'));
    if(state.running&&state.piece)state.piece.shape.forEach((row,y)=>row.forEach((cell,x)=>{
      const target=board[state.y+y], column=state.x+x;
      if(cell&&target&&column>=0&&column<target.length)target[column]=state.piece.k;
    }));
    return {time:Math.round(state.elapsed),score:state.score,lines:state.lines,combo:state.combo+1,board:board.map(row=>row.join('')).join('')};
  }

  function showReplay(replay) {
    const dialog=document.createElement('dialog');
    dialog.className='clash-replay';
    dialog.setAttribute('aria-label','Replay Tetris Clash');
    dialog.innerHTML='<header><h2>Replay Tetris Clash</h2><button type="button" data-close>Fermer</button></header><canvas aria-label="Terrain du replay"></canvas><p role="status"></p><input type="range" min="0" value="0" aria-label="Position du replay"><footer><button type="button" data-play>Lire</button><button type="button" data-combo>Meilleur combo</button></footer>';
    const canvas=dialog.querySelector('canvas'), context=canvas.getContext('2d');
    const slider=dialog.querySelector('input'), label=dialog.querySelector('p');
    const play=dialog.querySelector('[data-play]');
    const frames=replay.frames, colors=window.DocSpaceBlocks.colors;
    canvas.width=replay.cols*20;canvas.height=replay.rows*20;
    slider.max=frames.length-1;
    let animation=0;
    function draw(index){
      const frame=frames[index];
      slider.value=index;
      context.fillStyle='#10131e';context.fillRect(0,0,canvas.width,canvas.height);
      for(let i=0;i<frame.board.length;i++){
        const color=colors[frame.board[i]];
        if(!color)continue;
        context.fillStyle=color;context.fillRect(i%replay.cols*20,Math.floor(i/replay.cols)*20,19,19);
      }
      label.textContent=(frame.time/1000).toFixed(1)+' s · '+frame.score.toLocaleString('fr-FR')+' pts · '+frame.lines+' lignes';
    }
    function pause(){cancelAnimationFrame(animation);animation=0;play.textContent='Lire';}
    play.onclick=()=>{
      if(animation)return pause();
      let index=Number(slider.value);
      if(index===frames.length-1)index=0;
      const start=performance.now()-frames[index].time;
      play.textContent='Pause';
      function step(now){
        while(index+1<frames.length&&frames[index+1].time<=now-start)index++;
        draw(index);
        if(index===frames.length-1)return pause();
        animation=requestAnimationFrame(step);
      }
      animation=requestAnimationFrame(step);
    };
    slider.oninput=()=>{pause();draw(Number(slider.value));};
    dialog.querySelector('[data-combo]').onclick=()=>{
      pause();
      const best=frames.reduce((index,frame,current)=>frame.combo>frames[index].combo?current:index,0);
      draw(best);
    };
    dialog.querySelector('[data-close]').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>{pause();dialog.remove();},{once:true});
    document.body.append(dialog);dialog.showModal();draw(0);
  }
  window.DocSpaceClashPresentation={shader,capture,showReplay};
})();
