  "use client";
  import { useState, useEffect } from "react";
  import { db, auth } from "@/firebase/config";
  import { collection, query, getDocs, orderBy } from "firebase/firestore";
  import { useAuthState } from "react-firebase-hooks/auth";
  import { useRouter } from "next/navigation";
  import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend } from "recharts";
  import * as XLSX from "xlsx";
  import { Download, PlusCircle, LayoutDashboard, LogOut, Loader2, TrendingUp, TrendingDown, Wallet } from "lucide-react";
  import Link from "next/link";

  const COLORS = ["#293c2a", "#463528", "#c9b091", "#82ca9d", "#ffc658", "#ff8042", "#0088FE"];

  export default function DashboardPage() {
    const [user, loadingAuth] = useAuthState(auth);
    const router = useRouter();
    const [allData, setAllData] = useState([]);
    const [activeTab, setActiveTab] = useState("Ayasa House");
    const [timeFilter, setTimeFilter] = useState("bulan");   
    const [loadingData, setLoadingData] = useState(true);

    useEffect(() => {
      if (!loadingAuth && !user) router.push("/");
    }, [user, loadingAuth, router]);

    useEffect(() => {
      if (user) {
        const fetchData = async () => {
          const q = query(collection(db, "transaksi"), orderBy("tanggal", "desc"));
          const querySnapshot = await getDocs(q);
          const res = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setAllData(res);
          setLoadingData(false);
        };
        fetchData();
      }
    }, [user]);

    //   LOGIKA FILTERING (Lokasi + Waktu)
    const filteredData = allData.filter(item => {
      if (!item.tanggal) return false;
      const itemDate = item.tanggal.toDate();
      const now = new Date();
    
      const matchLokasi = item.lokasi === activeTab;
      let matchTime = false;

      if (timeFilter === "hari") {
        matchTime = itemDate.toDateString() === now.toDateString();
      } else if (timeFilter === "bulan") {
        matchTime = itemDate.getMonth() === now.getMonth() && itemDate.getFullYear() === now.getFullYear();
      } else if (timeFilter === "tahun") {
        matchTime = itemDate.getFullYear() === now.getFullYear();
      }

      return matchLokasi && matchTime;
    });

    //   KALKULASI RINGKASAN
    const totalMasuk = filteredData.filter(i => i.tipe === "masuk").reduce((a, b) => a + b.nominal, 0);
    const totalKeluar = filteredData.filter(i => i.tipe === "keluar").reduce((a, b) => a + b.nominal, 0);
    const profit = totalMasuk - totalKeluar;

    //   DATA UNTUK CHART KATEGORI (PENGELUARAN SAJA)
    const categoryData = filteredData.filter(i => i.tipe === "keluar").reduce((acc, curr) => {
      const found = acc.find(item => item.name === curr.kategori);
      if (found) found.value += curr.nominal;
      else acc.push({ name: curr.kategori, value: curr.nominal });
      return acc;
    }, []);

    //   DATA UNTUK CHART PERBANDINGAN (ARUS KAS)
    const cashflowData = [
      { name: "Pemasukan", nominal: totalMasuk, fill: "#3b82f6" },
      { name: "Pengeluaran", nominal: totalKeluar, fill: "#ef4444" }
    ];

    const chartData = filteredData.reduce((acc, curr) => {
        const found = acc.find(item => item.name === curr.kategori);
            if (found) found.value += curr.nominal;
            else acc.push({ name: curr.kategori, value: curr.nominal });
            return acc;
    }, []);

    const exportExcel = () => {
      const worksheet = XLSX.utils.json_to_sheet(filteredData.map(item => ({
        Tanggal: item.tanggal?.toDate().toLocaleDateString(),
        Tipe: item.tipe?.toUpperCase(),
        Kategori: item.kategori,
        Nominal: item.nominal,
        Keterangan: item.keterangan
      })));
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, `Laporan`);
      XLSX.writeFile(workbook, `Laporan_${activeTab}_${timeFilter}.xlsx`);
    };

    if (loadingAuth || loadingData) return (
      <div className="h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="animate-spin text-[#293c2a]" size={40} />
      </div>
    );

    return (
      <div className="min-h-screen bg-gray-50 text-black flex flex-col md:flex-row font-[family-name:var(--font-poppins)]">
        {/* Sidebar */}
        <aside className="w-full md:w-64 bg-[#293c2a] text-white p-6 flex flex-col shadow-xl">
          <div className="mb-10 text-center md:text-left">
            <h2 className="text-2xl font-bold text-[#c9b091] tracking-tighter">AYASA <span className="text-white">Admin</span></h2>
          </div>
          <nav className="flex-1 space-y-2">
            <Link href="/dashboard" className="flex items-center gap-3 p-3 bg-white/10 rounded-xl font-medium border-l-4 border-[#c9b091]">
              <LayoutDashboard size={20} /> Dashboard
            </Link>
            <Link href="/tambah" className="flex items-center gap-3 p-3 hover:bg-white/5 rounded-xl transition">
              <PlusCircle size={20} /> Tambah Data
            </Link>
          </nav>
          <button onClick={() => auth.signOut()} className="mt-auto flex items-center gap-3 p-3 text-red-300 hover:bg-red-900/30 rounded-xl transition font-bold">
            <LogOut size={20} /> Logout
          </button>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-4 md:p-8 overflow-y-auto">
          {/* Header Section */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
            <div>
              <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Financial Overview</h1>
              <p className="text-gray-500 text-sm italic">Laporan untuk {activeTab} ({timeFilter})</p>
            </div>
            <button onClick={exportExcel} className="w-full md:w-auto flex items-center justify-center gap-2 bg-[#463528] text-white px-6 py-3 rounded-xl hover:shadow-2xl transition-all active:scale-95">
              <Download size={18} /> Unduh (.xlsx)
            </button>
          </div>

          {/* Global Filters */}
          <div className="flex flex-col md:flex-row gap-4 mb-8">
            <div className="flex bg-gray-200 p-1 rounded-xl w-fit">
              {["Ayasa House", "Little Jogja Homestay"].map((loc) => (
                <button key={loc} onClick={() => setActiveTab(loc)} className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${activeTab === loc ? "bg-[#293c2a] text-white shadow-md" : "text-gray-500"}`}>{loc}</button>
              ))}
            </div>
            <div className="flex bg-gray-200 p-1 rounded-xl w-fit border border-gray-300">
              {[ {v: "hari", l: "Harian"}, {v: "bulan", l: "Bulanan"}, {v: "tahun", l: "Tahunan"} ].map((t) => (
                <button key={t.v} onClick={() => setTimeFilter(t.v)} className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${timeFilter === t.v ? "bg-orange-600 text-white shadow-md" : "text-gray-500"}`}>{t.l}</button>
              ))}
           </div>
         </div>

        {/* Bar Chart */}
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
            <h3 className="font-bold mb-6 text-gray-700 uppercase tracking-widest text-xs">Statistik Biaya per Kategori</h3>
            <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <XAxis 
                    dataKey="name" 
                    fontSize={10} 
                    axisLine={false} 
                    tickLine={false} 
                    />
                    <YAxis fontSize={10} axisLine={false} tickLine={false} />
                    <Tooltip 
                    cursor={{ fill: '#f9fafb' }} 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }} 
                    />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                    {/* Mapping warna yang sama dengan Pie Chart */}
                    {categoryData.map((entry, index) => (
                        <Cell 
                        key={`cell-${index}`} 
                        fill={COLORS[index % COLORS.length]} 
                        />
                    ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
            </div>
          </div>

          {/* Cards Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white p-6 rounded-3xl shadow-sm border-l-8 border-blue-500 relative overflow-hidden">
              <TrendingUp className="absolute right-[-10px] bottom-[-10px] text-blue-50 opacity-10" size={100} />
              <p className="text-gray-400 text-xs font-bold uppercase mb-1">Total Pemasukan</p>
              <h3 className="text-2xl font-black text-blue-600">Rp {totalMasuk.toLocaleString()}</h3>
            </div>
            <div className="bg-white p-6 rounded-3xl shadow-sm border-l-8 border-red-500 relative overflow-hidden">
              <TrendingDown className="absolute right-[-10px] bottom-[-10px] text-red-50 opacity-10" size={100} />
              <p className="text-gray-400 text-xs font-bold uppercase mb-1">Total Pengeluaran</p>
              <h3 className="text-2xl font-black text-red-600">Rp {totalKeluar.toLocaleString()}</h3>
            </div>
            <div className={`bg-white p-6 rounded-3xl shadow-sm border-l-8 ${profit >= 0 ? 'border-green-600' : 'border-orange-600'}`}>
              <p className="text-gray-400 text-xs font-bold uppercase mb-1">Net Profit</p>
              <h3 className={`text-2xl font-black ${profit >= 0 ? 'text-green-700' : 'text-orange-700'}`}>Rp {profit.toLocaleString()}</h3>
            </div>
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
              <h3 className="font-bold mb-6 text-gray-700 uppercase tracking-widest text-[10px]">Cash Flow Comparison</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={cashflowData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <XAxis dataKey="name" fontSize={12} axisLine={false} tickLine={false} />
                    <YAxis fontSize={10} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{fill: 'transparent'}} />
                    <Bar dataKey="nominal" radius={[10, 10, 0, 0]}>
                      {cashflowData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
              <h3 className="font-bold mb-6 text-gray-700 uppercase tracking-widest text-[10px]">Pengeluaran per Kategori</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={categoryData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={85} paddingAngle={5}>
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend verticalAlign="bottom" height={36}/>
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* List Table */}
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-6 bg-gray-50/50 border-b flex justify-between items-center">
              <h3 className="font-bold text-gray-800">Riwayat Transaksi</h3>
              <Wallet className="text-black" size={20} />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50 text-[10px] text-gray-400 uppercase tracking-tighter">
                  <tr>
                    <th className="px-6 py-4">Waktu</th>
                    <th className="px-6 py-4">Tipe</th>
                    <th className="px-6 py-4">Kategori</th>
                    <th className="px-6 py-4 text-right">Nominal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {filteredData.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50 transition">
                      <td className="px-6 py-4 text-xs">{item.tanggal?.toDate().toLocaleDateString()}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded-md text-[10px] font-bold ${item.tipe === 'masuk' ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'}`}>
                          {item.tipe?.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-medium">{item.kategori}</td>
                      <td className={`px-6 py-4 text-right font-bold ${item.tipe === 'masuk' ? 'text-blue-600' : 'text-red-600'}`}>
                        {item.tipe === 'masuk' ? '+' : '-'} Rp {item.nominal.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    );
  }