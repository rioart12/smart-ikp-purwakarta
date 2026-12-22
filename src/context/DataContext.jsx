import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { parseCSV, transformData, transformTwitterData, transformInstagramData, mergeData } from '../utils/csvParser';

const DataContext = createContext(null);

export function DataProvider({ children }) {
    const [data, setData] = useState(null);
    const [ytData, setYtData] = useState(null);
    const [twData, setTwData] = useState(null);
    const [igData, setIgData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const loadAllData = useCallback(() => {
        setLoading(true);
        Promise.all([
            fetch('/data_purwakarta.csv').then(r => r.ok ? r.text() : '').catch(() => ''),
            fetch('/data_twitter.csv').then(r => r.ok ? r.text() : '').catch(() => ''),
            fetch('/data_instagram.csv').then(r => r.ok ? r.text() : '').catch(() => ''),
        ])
            .then(([ytCsv, twCsv, igCsv]) => {
                // Parse YouTube
                let yt = null;
                if (ytCsv) {
                    const rows = parseCSV(ytCsv);
                    if (rows.length > 0) yt = transformData(rows);
                }

                // Parse Twitter
                let tw = null;
                if (twCsv) {
                    const rows = parseCSV(twCsv);
                    if (rows.length > 0) tw = transformTwitterData(rows);
                }

                // Parse Instagram
                let ig = null;
                if (igCsv) {
                    const rows = parseCSV(igCsv);
                    if (rows.length > 0) ig = transformInstagramData(rows);
                }

                // Store individual sources
                setYtData(yt);
                setTwData(tw);
                setIgData(ig);

                // Merge all sources
                const merged = mergeData(yt, tw, ig);
                setData(merged);
                setLoading(false);
            })
            .catch(err => {
                console.error('Error loading data:', err);
                setError(err.message);
                setLoading(false);
            });
    }, []);

    useEffect(() => {
        loadAllData();
    }, [loadAllData]);

    // refreshData can be called after scraping completes to reload CSV data
    const refreshData = useCallback(() => {
        console.log('[DataContext] Refreshing data after scraping...');
        loadAllData();
    }, [loadAllData]);

    return (
        <DataContext.Provider value={{ data, ytData, twData, igData, loading, error, refreshData }}>
            {children}
        </DataContext.Provider>
    );
}

export function useData() {
    const ctx = useContext(DataContext);
    if (!ctx) throw new Error('useData must be used within DataProvider');
    return ctx;
}
