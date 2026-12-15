'use client';
import { useEffect } from 'react';
import { start } from './ui';

let started = false;

export default function Page() {
  useEffect(() => { if (!started) { started = true; start(); } }, []);
  return (
    <>
      <div className="app">
        <aside>
          <h1>Bucket Storage</h1>
          <button className="btn pri" id="nb">Buat bucket</button>
          <div id="blist" />
          <div className="meta" id="foot" />
        </aside>
        <main>
          <div className="top">
            <div id="title" />
            <input id="q" type="search" placeholder="Cari nama..." autoComplete="off" aria-label="Cari nama file" />
            <button className="btn" id="nf">Folder baru</button>
            <button className="btn pri" id="up">Unggah file</button>
            <button className="btn dng" id="dbtn">Hapus bucket</button>
          </div>
          <div id="crumb" className="meta" />
          <div id="drop" className="drop" />
          <div className="card" id="list" />
        </main>
      </div>
      <input type="file" id="fi" multiple accept=".pdf,.docx,.xlsx,.jpg,.jpeg" hidden />
      <dialog id="dlg">
        <form method="dialog">
          <h3 id="dT" />
          <input id="dI" />
          <div className="act">
            <button className="btn pri" id="dO" value="ok" />
            <button className="btn" value="cancel">Batal</button>
          </div>
        </form>
      </dialog>
      <div id="toast" hidden />
    </>
  );
}
