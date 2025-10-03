
import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import GlobalNavbar from './components/GlobalNavbar';
import Accueil from './HomeSolo';
import SeriesPage from './SeriesPage';
import Reader from './Reader';
import Colorisation from './Colorisation';
import About from './About';
import Featured from './Featured';
import OneShot from './OneShot';
import TextReaderPage from './textreader/TextReaderPage';
import Admin from './pages/Admin';

function App() {
  return (
    <BrowserRouter>
      <GlobalNavbar />
      <Routes>
        <Route path="/" element={<Accueil />} />
        <Route path="/colorisations" element={<Colorisation />} />
        <Route path="/about" element={<About />} />
        <Route path="/featured" element={<Featured />} />
        <Route path="/oneshot" element={<OneShot />} />
        <Route path="/series/:slug" element={<SeriesPage />} />
        <Route path="/reader/:series/:chapter" element={<Reader />} />
        <Route path="/text/:series/:chapter" element={<TextReaderPage />} />
        <Route path="/admin" element={<Admin />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
