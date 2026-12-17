import { useMemo, useState } from 'react';
import {
  buildFilterOptions,
  emptyFilters,
  filterRows,
  computeMetrics,
  computeInsights,
} from '../../lib/aggregate.js';
import FilterBar from './FilterBar.jsx';
import KpiCards from './KpiCards.jsx';
import InsightsPanel from './InsightsPanel.jsx';
import ChartCard from './ChartCard.jsx';
import DataTable from './DataTable.jsx';
import RankedBarChart from './charts/RankedBarChart.jsx';
import CategoryPie from './charts/CategoryPie.jsx';
import TrendLineChart from './charts/TrendLineChart.jsx';
import CreditBarChart from './charts/CreditBarChart.jsx';
import StackedYearBarChart from './charts/StackedYearBarChart.jsx';
import DimensionYearStackedBarChart from './charts/DimensionYearStackedBarChart.jsx';
import CrossTabTable from './CrossTabTable.jsx';
import AngkatanTrendTable from './AngkatanTrendTable.jsx';
import CollaborationTable from './CollaborationTable.jsx';
import TopStudentsTable from './TopStudentsTable.jsx';
import { orderedSegmentColorScale } from '../../lib/chartTheme.js';

/** Everything below a dashboard's header (filters, KPIs, insights, every
 *  chart/table section) — shared by the single-report view (DashboardPage)
 *  and the multi-report aggregate view (DashboardReportPage). Owns its own
 *  filter state so each mounted instance filters independently. */
export default function DashboardBody({ rows }) {
  const [filters, setFilters] = useState(emptyFilters());

  const filterOptions = useMemo(() => buildFilterOptions(rows), [rows]);
  const filteredRows = useMemo(() => filterRows(rows, filters), [rows, filters]);
  const metrics = useMemo(() => computeMetrics(filteredRows), [filteredRows]);
  const insights = useMemo(() => computeInsights(metrics), [metrics]);

  function handleFilterChange(key, next) {
    setFilters((prev) => ({ ...prev, [key]: next }));
  }

  return (
    <>
      <div className="mt-6">
        <FilterBar options={filterOptions} filters={filters} onChange={handleFilterChange} onReset={() => setFilters(emptyFilters())} />
      </div>

      <div className="mt-6">
        <KpiCards metrics={metrics} />
      </div>

      {insights.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-[var(--text-muted)]">Insights</h2>
          <InsightsPanel insights={insights} />
        </div>
      )}

      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <ChartCard title="Tren Prestasi & Mahasiswa Terlibat" subtitle="Perbandingan antar tahun ajaran">
          <TrendLineChart
            data={metrics.byYear}
            lines={[
              { dataKey: 'value', name: 'Prestasi' },
              { dataKey: 'mahasiswa', name: 'Mahasiswa Terlibat' },
            ]}
          />
        </ChartCard>
        <ChartCard title="Tren Credit Point" subtitle="Akumulasi credit point per tahun ajaran" delay={0.05}>
          <CreditBarChart data={metrics.byYear} />
        </ChartCard>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <ChartCard title="Komposisi Scope Kompetisi per Tahun" subtitle="Internasional, nasional, regional, dst." delay={0.05}>
          <StackedYearBarChart data={metrics.byYearScope} />
        </ChartCard>
        <ChartCard title="Distribusi Scope Kompetisi" subtitle="Total pada cakupan filter saat ini" delay={0.1}>
          <CategoryPie data={metrics.byScope} />
        </ChartCard>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <ChartCard title="Prestasi per Program Studi" subtitle="Diurutkan dari yang terbanyak, dikomparasi per tahun ajaran" delay={0.05}>
          <DimensionYearStackedBarChart data={metrics.byMajorYear} />
        </ChartCard>
        <ChartCard title="Prestasi per Fakultas" subtitle="Diurutkan dari yang terbanyak, dikomparasi per tahun ajaran" delay={0.1}>
          <DimensionYearStackedBarChart data={metrics.byFacultyYear} />
        </ChartCard>
      </div>

      <div className="mt-5">
        <ChartCard title="Credit Point per Program Studi" subtitle="Akumulasi credit point per prodi, dikomparasi per tahun ajaran" delay={0.05}>
          <DimensionYearStackedBarChart data={metrics.creditByMajorYear} height={360} />
        </ChartCard>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <ChartCard title="Tingkat Pencapaian" subtitle="Juara, finalis, peserta">
          <CategoryPie data={metrics.byStatus} height={240} />
        </ChartCard>
        <ChartCard title="Bentuk Partisipasi" subtitle="Individu vs. tim" delay={0.05}>
          <CategoryPie data={metrics.byParticipant} height={240} />
        </ChartCard>
        <ChartCard title="Moda Pelaksanaan" subtitle="Daring vs. luring" delay={0.1}>
          <CategoryPie data={metrics.byBentuk} height={240} />
        </ChartCard>
        <ChartCard title="Tipe Kegiatan" subtitle="Akademik vs. non akademik" delay={0.15}>
          <CategoryPie data={metrics.byCategory} height={240} />
        </ChartCard>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <ChartCard title="Penyelenggara Kompetisi Teratas" subtitle="Top 8 berdasarkan jumlah prestasi" delay={0.05} className="lg:col-span-1">
          <RankedBarChart data={metrics.byOrganizer} color="#4a3aa7" height={260} />
        </ChartCard>
        <ChartCard title="Kategori Simkatmawa" subtitle="Distribusi kategori pelaporan Simkatmawa" delay={0.1}>
          <CategoryPie data={metrics.byKategoriSimkatmawa} height={260} />
        </ChartCard>
        <ChartCard title="Represent" subtitle="Mahasiswa mewakili siapa saat berkompetisi" delay={0.15}>
          <CategoryPie data={metrics.byRepresent} height={260} />
        </ChartCard>
      </div>

      <div className="mt-8">
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-[var(--text-muted)]">Tren Angkatan Mahasiswa</h2>
        <div className="grid gap-5 lg:grid-cols-2">
          <ChartCard title="Tren Prestasi per Angkatan" subtitle="Gabungan seluruh mahasiswa, dari angkatan tertua ke termuda">
            <TrendLineChart
              data={metrics.byAngkatan}
              lines={[
                { dataKey: 'value', name: 'Prestasi' },
                { dataKey: 'mahasiswa', name: 'Mahasiswa Terlibat' },
              ]}
            />
          </ChartCard>
          <ChartCard title="Rekap per Angkatan" subtitle="Total prestasi, mahasiswa, dan credit point" delay={0.05}>
            <AngkatanTrendTable data={metrics.byAngkatan} />
          </ChartCard>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <ChartCard title="Prestasi per Program Studi berdasarkan Angkatan" subtitle="Top 12 prodi, komposisi angkatan mahasiswa yang terlibat" delay={0.1}>
            <DimensionYearStackedBarChart
              data={metrics.byMajorAngkatan}
              segments={metrics.majorAngkatanSegments}
              colorForSegment={orderedSegmentColorScale(metrics.majorAngkatanSegments)}
            />
          </ChartCard>
          <ChartCard title="Prestasi per Fakultas berdasarkan Angkatan" subtitle="Komposisi angkatan mahasiswa yang terlibat" delay={0.15}>
            <DimensionYearStackedBarChart
              data={metrics.byFacultyAngkatan}
              segments={metrics.facultyAngkatanSegments}
              colorForSegment={orderedSegmentColorScale(metrics.facultyAngkatanSegments)}
            />
          </ChartCard>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <ChartCard title="Detail Prodi × Angkatan" subtitle="Jumlah prestasi tiap prodi per angkatan" delay={0.1}>
            <CrossTabTable data={metrics.byMajorAngkatan} segments={metrics.majorAngkatanSegments} nameLabel="Prodi" />
          </ChartCard>
          <ChartCard title="Detail Fakultas × Angkatan" subtitle="Jumlah prestasi tiap fakultas per angkatan" delay={0.15}>
            <CrossTabTable data={metrics.byFacultyAngkatan} segments={metrics.facultyAngkatanSegments} nameLabel="Fakultas" />
          </ChartCard>
        </div>
      </div>

      <div className="mt-8">
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-[var(--text-muted)]">Kolaborasi Antar Program Studi</h2>
        <p className="mb-3 -mt-1 text-xs text-[var(--text-muted)]">
          Prestasi tim dengan anggota dari lebih dari satu prodi (Proposal No yang sama), dihitung 1x per kombinasi prodi per prestasi.
        </p>
        <ChartCard title="Kolaborasi Prodi Teratas" subtitle="Top 10 pasangan prodi berdasarkan jumlah prestasi tim lintas prodi">
          <RankedBarChart
            data={metrics.collaborations.map((c) => ({ name: c.name, value: c.count }))}
            color="#4a3aa7"
            height={280}
          />
        </ChartCard>
        <div className="mt-5">
          <ChartCard title="Detail Efektivitas Kolaborasi" subtitle="Total kolaborasi, jumlah juara, win rate, dan credit point per pasangan prodi" delay={0.05}>
            <CollaborationTable data={metrics.collaborations} />
          </ChartCard>
        </div>
      </div>

      <div className="mt-8">
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-[var(--text-muted)]">
          Mahasiswa Berprestasi ({metrics.topStudents.length} mahasiswa)
        </h2>
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 shadow-sm">
          <TopStudentsTable students={metrics.topStudents} />
        </div>
      </div>

      <div className="mt-8">
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-[var(--text-muted)]">
          Data Prestasi ({metrics.totalPrestasi} unik)
        </h2>
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 shadow-sm">
          <DataTable achievements={metrics.achievements} />
        </div>
      </div>
    </>
  );
}
