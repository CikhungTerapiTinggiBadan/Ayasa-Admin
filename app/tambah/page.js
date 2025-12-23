"use client";
import { useState } from "react";
import { db } from "@/firebase/config";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { Save, ArrowLeft, Plus, Minus } from "lucide-react";
import Link from "next/link";

export default function TambahDataPage() {
  const [tipe, setTipe] = useState("keluar"); // 'masuk' atau 'keluar'
  const [formData, setFormData] = useState({
    lokasi: "Ayasa House",
    kategori: "Biaya Listrik",
    nominal: "",
    keterangan: ""
  });

  const kategoriKeluar = ["Biaya Listrik", "Biaya Laundry", "Biaya Cleaning Service", "Biaya Habis Pakai", "Biaya Perlengkapan", "Biaya Perawatan Rumah", "Biaya lain-lain"];
  const kategoriMasuk = ["Booking Kamar", "Sewa Kendaraan", "Lain-lain"];

  const handleSimpan = async (e) => {
    e.preventDefault();
    if (!formData.nominal) return alert("Isi nominal!");

    try {
      await addDoc(collection(db, "transaksi"), {
        ...formData,
        tipe: tipe, // 'masuk' atau 'keluar'
        nominal: parseInt(formData.nominal),
        tanggal: serverTimestamp()
      });
      alert(`Data ${tipe === 'masuk' ? 'Pemasukan' : 'Pengeluaran'} Berhasil Disimpan!`);
      setFormData({ ...formData, nominal: "", keterangan: "" });
    } catch (err) {
      alert("Error: " + err.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#293c2a] p-4 md:p-10 flex justify-center items-start">
      <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden">
        <div className="p-6 bg-white border-b flex items-center justify-between">
          <Link href="/dashboard" className="text-gray-500 flex items-center gap-2 hover:text-black font-bold">
            <ArrowLeft size={20} /> KEMBALI
          </Link>
          <div className="flex bg-gray-100 p-1 rounded-lg">
            <button onClick={() => setTipe("keluar")} className={`px-4 py-1 rounded-md text-xs font-bold ${tipe === 'keluar' ? 'bg-red-500 text-white' : 'text-gray-400'}`}>PENGELUARAN</button>
            <button onClick={() => setTipe("masuk")} className={`px-4 py-1 rounded-md text-xs font-bold ${tipe === 'masuk' ? 'bg-blue-500 text-white' : 'text-gray-400'}`}>PEMASUKAN</button>
          </div>
        </div>

        <form onSubmit={handleSimpan} className="p-8 space-y-5 text-black">
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Lokasi</label>
            <div className="grid grid-cols-2 gap-2">
              {["Ayasa House", "Little Jogja Homestay"].map(loc => (
                <button key={loc} type="button" onClick={() => setFormData({...formData, lokasi: loc})} 
                className={`py-2 rounded-lg text-xs font-bold border-2 ${formData.lokasi === loc ? 'border-black bg-[#293c2a] text-white' : 'border-gray-100 text-gray-400'}`}>
                  {loc}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Kategori {tipe}</label>
            <select className="w-full border-2 border-black p-3 rounded-xl outline-none" 
            value={formData.kategori} onChange={(e) => setFormData({...formData, kategori: e.target.value})}>
              {(tipe === "keluar" ? kategoriKeluar : kategoriMasuk).map(k => <option key={k} value={k}>{k}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Nominal (Rp)</label>
            <input type="number" className="w-full border-2 border-black p-3 text-black rounded-xl text-lg font-mono" placeholder="0"
            value={formData.nominal} onChange={(e) => setFormData({...formData, nominal: e.target.value})} />
          </div>

          <button type="submit" className={`w-full py-4 rounded-xl font-bold text-white shadow-lg flex items-center justify-center gap-2 ${tipe === 'keluar' ? 'bg-red-600' : 'bg-blue-600'}`}>
            <Save size={20} /> SIMPAN {tipe.toUpperCase()}
          </button>
        </form>
      </div>
    </div>
  );
}