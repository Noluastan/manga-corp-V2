// Utility to get latest chapter for series
export const getLatestChapter = async (seriesSlug) => {
  try {
    const response = await fetch(`/data/chapters-data.json?t=${Date.now()}`, { cache: 'no-store' });
    const data = await response.json();
    const chapters = data[seriesSlug] || [];
    
    if (chapters.length === 0) return null;
    
    const latestChapterNumber = Math.max(...chapters.map(ch => ch.number));
    const latestChapter = chapters.find(ch => ch.number === latestChapterNumber);
    
    return {
      number: latestChapterNumber,
      title: latestChapter.title,
      folder: latestChapter.folder
    };
  } catch (error) {
    console.error('Error loading chapters:', error);
    return null;
  }
};

// Get all series with their latest chapters
export const getSeriesWithLatestChapters = async () => {
  try {
    const response = await fetch(`/data/chapters-data.json?t=${Date.now()}`, { cache: 'no-store' });
    const data = await response.json();
    
    const seriesWithChapters = {};
    
    for (const [seriesSlug, chapters] of Object.entries(data)) {
      if (chapters.length > 0) {
        const latestChapterNumber = Math.max(...chapters.map(ch => ch.number));
        seriesWithChapters[seriesSlug] = latestChapterNumber;
      }
    }
    
    return seriesWithChapters;
  } catch (error) {
    console.error('Error loading chapters:', error);
    return {};
  }
};