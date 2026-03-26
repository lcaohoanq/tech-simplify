import { useState, useCallback } from "react";
import { motion, AnimatePresence, useAnimation } from "framer-motion";

// ─── Types ───────────────────────────────────────────────────────────────────

interface FileItem {
  name: string;
  content: string;
}

type ContainerStatus = "running" | "deleted" | "recreating";

// ─── Constants ───────────────────────────────────────────────────────────────

const INITIAL_HOST_FILES: FileItem[] = [
  { name: "app.js", content: "console.log('Hello from host')" },
  { name: "config.json", content: '{ "env": "dev" }' },
];

const INITIAL_VOLUME_FILES: FileItem[] = [
  { name: "db.sqlite", content: "users: 12 records" },
  { name: "meta.txt", content: "created by container" },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

const spring = { type: "spring", stiffness: 320, damping: 28 };
const fastSpring = { type: "spring", stiffness: 400, damping: 32 };

// ─── Root ────────────────────────────────────────────────────────────────────

export default function DockerVolumeLab() {
  // Bind mount state
  const [hostFiles, setHostFiles] = useState<FileItem[]>(INITIAL_HOST_FILES);
  const [bindContainer, setBindContainer] = useState<ContainerStatus>("running");
  const [bindLog, setBindLog] = useState<string[]>([]);

  // Named volume state
  const [volumeFiles] = useState<FileItem[]>(INITIAL_VOLUME_FILES);
  const [namedContainer, setNamedContainer] = useState<ContainerStatus>("running");
  const [volumeAlive, setVolumeAlive] = useState(true);
  const [namedLog, setNamedLog] = useState<string[]>([]);

  // ── Bind Mount Actions ──

  const handleEditHostFile = useCallback((idx: number) => {
    setHostFiles((prev) => {
      const next = [...prev];
      const file = next[idx];
      const stamp = new Date().toLocaleTimeString("vi-VN", { hour12: false });
      next[idx] = {
        ...file,
        content: file.name === "app.js"
          ? `console.log('Edited at ${stamp}')`
          : `{ "env": "production", "updated": "${stamp}" }`,
      };
      return next;
    });
    setBindLog((l) => [`[${ts()}] Host: file edited → container sees change instantly ⚡`, ...l.slice(0, 4)]);
  }, []);

  const handleDeleteBindContainer = useCallback(() => {
    setBindContainer("deleted");
    setBindLog((l) => [`[${ts()}] Container deleted. Host files untouched 📁`, ...l.slice(0, 4)]);
  }, []);

  const handleRecreateBindContainer = useCallback(async () => {
    setBindContainer("recreating");
    setBindLog((l) => [`[${ts()}] Recreating container…`, ...l.slice(0, 4)]);
    await delay(1400);
    setBindContainer("running");
    setBindLog((l) => [`[${ts()}] Container back! Bind mount reconnects host files instantly ✅`, ...l.slice(0, 4)]);
  }, []);

  // ── Named Volume Actions ──

  const handleDeleteNamedContainer = useCallback(() => {
    setNamedContainer("deleted");
    setNamedLog((l) => [`[${ts()}] Container deleted. Volume "app_data" still exists 💾`, ...l.slice(0, 4)]);
  }, []);

  const handleRecreateNamedContainer = useCallback(async () => {
    setNamedContainer("recreating");
    setNamedLog((l) => [`[${ts()}] Recreating container…`, ...l.slice(0, 4)]);
    await delay(1400);
    setNamedContainer("running");
    setVolumeAlive(true);
    setNamedLog((l) => [`[${ts()}] Container back! Volume mounted → data still intact 🎉`, ...l.slice(0, 4)]);
  }, []);

  return (
    <div
      className="min-h-screen text-slate-100 p-6 md:p-10"
      style={{
        background: "radial-gradient(ellipse 90% 70% at 50% -10%, #0f2540 0%, #060d1a 60%)",
        fontFamily: "'IBM Plex Mono', 'Fira Code', monospace",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@300;400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #334155; border-radius: 9999px; }
      `}</style>

      <div className="max-w-7xl mx-auto space-y-10">

        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: -24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-3"
        >
          <div className="flex items-center gap-3">
            <span
              className="text-xs tracking-[0.3em] uppercase px-3 py-1 rounded-full border"
              style={{ color: "#38bdf8", borderColor: "rgba(56,189,248,0.3)", background: "rgba(56,189,248,0.07)" }}
            >
              Interactive Lab
            </span>
            <span className="text-xs text-slate-500 tracking-widest">v2.0</span>
          </div>
          <h1
            className="text-4xl md:text-6xl font-bold tracking-tight"
            style={{ letterSpacing: "-0.03em" }}
          >
            Docker Volumes
          </h1>
          <p className="text-slate-400 max-w-2xl text-sm md:text-base leading-relaxed">
            Thực hành trực tiếp: edit file, xóa container, recreate container —{" "}
            <span style={{ color: "#38bdf8" }}>bind mount</span> vs{" "}
            <span style={{ color: "#a78bfa" }}>named volume</span> hoạt động khác nhau thế nào.
          </p>
        </motion.header>

        {/* Two panels side by side */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">

          {/* ── BIND MOUNT PANEL ── */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          >
            <Panel
              accentColor="#38bdf8"
              title="Bind Mount"
              subtitle="Host folder ↔ Container folder"
              command="docker run -v $(pwd)/src:/app node-app"
              log={bindLog}
            >
              {/* Host box */}
              <BoxLabel label="HOST  ./src" color="#38bdf8" />
              <div className="space-y-2">
                {hostFiles.map((file, i) => (
                  <HostFileCard
                    key={file.name}
                    file={file}
                    onEdit={() => handleEditHostFile(i)}
                    accentColor="#38bdf8"
                  />
                ))}
              </div>

              {/* Arrow */}
              <MountArrow color="#38bdf8" label="bind mount" />

              {/* Container */}
              <BoxLabel label="CONTAINER  /app" color="#38bdf8" />
              <ContainerBox status={bindContainer} accentColor="#38bdf8">
                <AnimatePresence mode="wait">
                  {bindContainer === "running" && (
                    <motion.div
                      key="running"
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="space-y-2"
                    >
                      {hostFiles.map((file) => (
                        <MirrorFileCard key={file.name} file={file} />
                      ))}
                      <div className="pt-1 text-xs" style={{ color: "#38bdf8" }}>
                        ↑ same files as host, live sync
                      </div>
                    </motion.div>
                  )}
                  {bindContainer === "deleted" && <DeletedState color="#38bdf8" />}
                  {bindContainer === "recreating" && <RecreatingSpin color="#38bdf8" />}
                </AnimatePresence>
              </ContainerBox>

              {/* Action buttons */}
              <ActionRow>
                <ActionBtn
                  color="#38bdf8"
                  disabled={bindContainer !== "running"}
                  onClick={handleDeleteBindContainer}
                  icon="🗑"
                  label="Delete Container"
                />
                <ActionBtn
                  color="#38bdf8"
                  disabled={bindContainer === "running" || bindContainer === "recreating"}
                  onClick={handleRecreateBindContainer}
                  icon="♻"
                  label="Recreate Container"
                />
              </ActionRow>

              <InsightBox color="#38bdf8">
                Recreate xong: bind mount kết nối lại file host{" "}
                <strong style={{ color: "#38bdf8" }}>ngay lập tức</strong>. File sửa bao giờ cũng từ host.
              </InsightBox>
            </Panel>
          </motion.div>

          {/* ── NAMED VOLUME PANEL ── */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <Panel
              accentColor="#a78bfa"
              title="Named Volume"
              subtitle="Docker-managed storage"
              command='docker run -v app_data:/data postgres'
              log={namedLog}
            >
              {/* Volume box */}
              <BoxLabel label="DOCKER VOLUME  app_data" color="#a78bfa" />
              <VolumeBox files={volumeFiles} alive={volumeAlive} accentColor="#a78bfa" />

              {/* Arrow */}
              <MountArrow color="#a78bfa" label="volume mount" />

              {/* Container */}
              <BoxLabel label="CONTAINER  /data" color="#a78bfa" />
              <ContainerBox status={namedContainer} accentColor="#a78bfa">
                <AnimatePresence mode="wait">
                  {namedContainer === "running" && (
                    <motion.div
                      key="running"
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="space-y-2"
                    >
                      {volumeFiles.map((f) => (
                        <MirrorFileCard key={f.name} file={f} />
                      ))}
                      <div className="pt-1 text-xs" style={{ color: "#a78bfa" }}>
                        ↑ data from Docker-managed volume
                      </div>
                    </motion.div>
                  )}
                  {namedContainer === "deleted" && <DeletedState color="#a78bfa" />}
                  {namedContainer === "recreating" && <RecreatingSpin color="#a78bfa" />}
                </AnimatePresence>
              </ContainerBox>

              {/* Action buttons */}
              <ActionRow>
                <ActionBtn
                  color="#a78bfa"
                  disabled={namedContainer !== "running"}
                  onClick={handleDeleteNamedContainer}
                  icon="🗑"
                  label="Delete Container"
                />
                <ActionBtn
                  color="#a78bfa"
                  disabled={namedContainer === "running" || namedContainer === "recreating"}
                  onClick={handleRecreateNamedContainer}
                  icon="♻"
                  label="Recreate Container"
                />
              </ActionRow>

              <InsightBox color="#a78bfa">
                Xóa container: volume{" "}
                <strong style={{ color: "#a78bfa" }}>vẫn tồn tại</strong>. Recreate xong, data mount trở lại
                nguyên vẹn.
              </InsightBox>
            </Panel>
          </motion.div>
        </div>

        {/* Diff table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <DiffTable />
        </motion.div>
      </div>
    </div>
  );
}

// ─── Panel wrapper ────────────────────────────────────────────────────────────

function Panel({
  accentColor,
  title,
  subtitle,
  command,
  children,
  log,
}: {
  accentColor: string;
  title: string;
  subtitle: string;
  command: string;
  children: React.ReactNode;
  log: string[];
}) {
  return (
    <div
      className="rounded-3xl border p-6 md:p-7 space-y-5 h-full"
      style={{
        borderColor: `${accentColor}22`,
        background: "rgba(8,16,30,0.85)",
        backdropFilter: "blur(12px)",
        boxShadow: `0 0 60px ${accentColor}0a, inset 0 1px 0 ${accentColor}18`,
      }}
    >
      <div>
        <h2 className="text-2xl font-bold" style={{ color: accentColor }}>{title}</h2>
        <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>
      </div>
      <code
        className="block text-xs rounded-xl px-4 py-3 overflow-x-auto"
        style={{ background: "rgba(0,0,0,0.5)", color: "#94a3b8", border: "1px solid rgba(255,255,255,0.06)" }}
      >
        <span style={{ color: accentColor, opacity: 0.7 }}>$ </span>{command}
      </code>
      {children}

      {/* Terminal log */}
      <div
        className="rounded-xl p-3 min-h-[80px] space-y-1"
        style={{ background: "rgba(0,0,0,0.6)", border: "1px solid rgba(255,255,255,0.05)" }}
      >
        <div className="text-xs text-slate-600 mb-2 uppercase tracking-widest">terminal log</div>
        <AnimatePresence>
          {log.map((line, i) => (
            <motion.div
              key={line}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1 - i * 0.18, x: 0 }}
              exit={{ opacity: 0 }}
              transition={fastSpring}
              className="text-xs"
              style={{ color: i === 0 ? accentColor : "#64748b" }}
            >
              {line}
            </motion.div>
          ))}
        </AnimatePresence>
        {log.length === 0 && (
          <div className="text-xs text-slate-700 italic">Thử bấm các nút bên dưới…</div>
        )}
      </div>
    </div>
  );
}

// ─── Host file card (editable) ────────────────────────────────────────────────

function HostFileCard({
  file,
  onEdit,
  accentColor,
}: {
  file: FileItem;
  onEdit: () => void;
  accentColor: string;
}) {
  return (
    <motion.div
      layout
      className="rounded-xl border p-3 flex items-start justify-between gap-3"
      style={{ borderColor: "rgba(255,255,255,0.07)", background: "rgba(255,255,255,0.03)" }}
    >
      <div className="min-w-0">
        <div className="text-xs font-semibold text-slate-200">{file.name}</div>
        <motion.div
          key={file.content}
          initial={{ color: accentColor }}
          animate={{ color: "#64748b" }}
          transition={{ duration: 1.2 }}
          className="text-xs mt-1 break-all"
        >
          {file.content}
        </motion.div>
      </div>
      <motion.button
        whileHover={{ scale: 1.07 }}
        whileTap={{ scale: 0.93 }}
        onClick={onEdit}
        className="shrink-0 text-xs rounded-lg px-2 py-1 font-semibold uppercase tracking-wider"
        style={{
          background: `${accentColor}18`,
          color: accentColor,
          border: `1px solid ${accentColor}40`,
        }}
      >
        Edit
      </motion.button>
    </motion.div>
  );
}

// ─── Mirror file card (read-only inside container) ───────────────────────────

function MirrorFileCard({ file }: { file: FileItem }) {
  return (
    <motion.div
      layout
      key={file.content}
      initial={{ scale: 0.97, opacity: 0.6 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={spring}
      className="rounded-xl border p-3"
      style={{ borderColor: "rgba(255,255,255,0.05)", background: "rgba(255,255,255,0.025)" }}
    >
      <div className="text-xs font-semibold text-slate-300">{file.name}</div>
      <div className="text-xs text-slate-500 mt-0.5 break-all">{file.content}</div>
    </motion.div>
  );
}

// ─── Volume box ───────────────────────────────────────────────────────────────

function VolumeBox({
  files,
  alive,
  accentColor,
}: {
  files: FileItem[];
  alive: boolean;
  accentColor: string;
}) {
  return (
    <motion.div
      animate={{
        boxShadow: alive
          ? `0 0 24px ${accentColor}28, inset 0 0 24px ${accentColor}08`
          : "none",
      }}
      className="rounded-2xl border p-4 space-y-2"
      style={{ borderColor: `${accentColor}30`, background: `${accentColor}08` }}
    >
      <div className="flex items-center gap-2 mb-2">
        <motion.div
          animate={{ scale: alive ? [1, 1.15, 1] : 1 }}
          transition={{ repeat: alive ? Infinity : 0, duration: 2.4, ease: "easeInOut" }}
          className="h-2 w-2 rounded-full"
          style={{ background: alive ? accentColor : "#334155" }}
        />
        <span className="text-xs" style={{ color: alive ? accentColor : "#475569" }}>
          {alive ? "volume alive" : "volume gone"}
        </span>
      </div>
      {files.map((f) => (
        <div
          key={f.name}
          className="rounded-xl border p-2.5"
          style={{ borderColor: "rgba(255,255,255,0.06)", background: "rgba(0,0,0,0.3)" }}
        >
          <div className="text-xs font-semibold text-slate-300">{f.name}</div>
          <div className="text-xs text-slate-500 mt-0.5">{f.content}</div>
        </div>
      ))}
    </motion.div>
  );
}

// ─── Container box ───────────────────────────────────────────────────────────

function ContainerBox({
  status,
  accentColor,
  children,
}: {
  status: ContainerStatus;
  accentColor: string;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      animate={{
        borderColor:
          status === "running"
            ? `${accentColor}40`
            : status === "recreating"
            ? `${accentColor}60`
            : "rgba(255,255,255,0.06)",
        background:
          status === "deleted"
            ? "rgba(0,0,0,0.2)"
            : "rgba(8,18,36,0.7)",
        boxShadow:
          status === "running"
            ? `0 0 20px ${accentColor}12`
            : "none",
      }}
      transition={{ duration: 0.4 }}
      className="rounded-2xl border p-4 min-h-[100px]"
    >
      {children}
    </motion.div>
  );
}

// ─── Deleted / recreating states ─────────────────────────────────────────────

function DeletedState({ color }: { color: string }) {
  return (
    <motion.div
      key="deleted"
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={spring}
      className="flex flex-col items-center justify-center py-6 gap-2"
    >
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 18, delay: 0.1 }}
        className="text-3xl"
      >
        💀
      </motion.div>
      <div className="text-xs text-slate-500">Container đã bị xóa</div>
    </motion.div>
  );
}

function RecreatingSpin({ color }: { color: string }) {
  return (
    <motion.div
      key="recreating"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col items-center justify-center py-6 gap-3"
    >
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 0.9, ease: "linear" }}
        className="h-7 w-7 rounded-full border-2 border-transparent"
        style={{ borderTopColor: color }}
      />
      <div className="text-xs" style={{ color }}>Đang tạo lại container…</div>
    </motion.div>
  );
}

// ─── Mount arrow ─────────────────────────────────────────────────────────────

function MountArrow({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-3 py-1">
      <motion.div
        animate={{ scaleX: [1, 1.05, 1] }}
        transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
        className="flex-1 h-px"
        style={{ background: `linear-gradient(90deg, ${color}00, ${color}80, ${color}00)` }}
      />
      <span className="text-xs tracking-widest uppercase" style={{ color, opacity: 0.7 }}>
        ⇕ {label}
      </span>
      <motion.div
        animate={{ scaleX: [1, 1.05, 1] }}
        transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
        className="flex-1 h-px"
        style={{ background: `linear-gradient(90deg, ${color}00, ${color}80, ${color}00)` }}
      />
    </div>
  );
}

// ─── Box label ───────────────────────────────────────────────────────────────

function BoxLabel({ label, color }: { label: string; color: string }) {
  return (
    <div
      className="text-xs tracking-[0.2em] uppercase font-semibold"
      style={{ color, opacity: 0.75 }}
    >
      {label}
    </div>
  );
}

// ─── Action row ───────────────────────────────────────────────────────────────

function ActionRow({ children }: { children: React.ReactNode }) {
  return <div className="flex gap-3 flex-wrap">{children}</div>;
}

function ActionBtn({
  color,
  disabled,
  onClick,
  icon,
  label,
}: {
  color: string;
  disabled: boolean;
  onClick: () => void;
  icon: string;
  label: string;
}) {
  return (
    <motion.button
      whileHover={disabled ? {} : { scale: 1.04, y: -1 }}
      whileTap={disabled ? {} : { scale: 0.96 }}
      onClick={disabled ? undefined : onClick}
      className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider rounded-xl px-4 py-2.5 transition-opacity"
      style={{
        background: disabled ? "rgba(255,255,255,0.04)" : `${color}18`,
        color: disabled ? "#475569" : color,
        border: `1px solid ${disabled ? "rgba(255,255,255,0.07)" : `${color}40`}`,
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <span>{icon}</span>
      <span>{label}</span>
    </motion.button>
  );
}

// ─── Insight box ─────────────────────────────────────────────────────────────

function InsightBox({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <div
      className="rounded-xl px-4 py-3 text-xs leading-relaxed text-slate-300"
      style={{ background: `${color}09`, borderLeft: `2px solid ${color}60` }}
    >
      💡 {children}
    </div>
  );
}

// ─── Diff table ──────────────────────────────────────────────────────────────

const DIFF_ROWS = [
  { aspect: "Dữ liệu quản lý bởi", bind: "Bạn (host path)", named: "Docker Engine" },
  { aspect: "Xóa container →", bind: "File host vẫn còn", named: "Volume vẫn còn" },
  { aspect: "Recreate →", bind: "Tự động mount lại", named: "Volume reattach" },
  { aspect: "Edit host file →", bind: "Container thấy ngay", named: "Không áp dụng" },
  { aspect: "Dùng cho", bind: "Dev / hot-reload", named: "DB / runtime data" },
  { aspect: "Portability", bind: "Phụ thuộc host path", named: "Docker quản lý" },
];

function DiffTable() {
  return (
    <div
      className="rounded-3xl border overflow-hidden"
      style={{ borderColor: "rgba(255,255,255,0.07)", background: "rgba(8,16,30,0.8)" }}
    >
      <div
        className="px-6 py-4 border-b text-xs tracking-[0.25em] uppercase text-slate-500"
        style={{ borderColor: "rgba(255,255,255,0.06)" }}
      >
        So sánh nhanh
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
              <th className="px-6 py-3 text-left text-slate-600 font-medium w-40">Tiêu chí</th>
              <th className="px-6 py-3 text-left font-semibold" style={{ color: "#38bdf8" }}>Bind Mount</th>
              <th className="px-6 py-3 text-left font-semibold" style={{ color: "#a78bfa" }}>Named Volume</th>
            </tr>
          </thead>
          <tbody>
            {DIFF_ROWS.map((row, i) => (
              <motion.tr
                key={row.aspect}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.07, duration: 0.4, ease: "easeOut" }}
                style={{ borderBottom: i < DIFF_ROWS.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none" }}
              >
                <td className="px-6 py-3 text-slate-500">{row.aspect}</td>
                <td className="px-6 py-3 text-slate-300">{row.bind}</td>
                <td className="px-6 py-3 text-slate-300">{row.named}</td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Utils ───────────────────────────────────────────────────────────────────

function ts() {
  return new Date().toLocaleTimeString("vi-VN", { hour12: false });
}

function delay(ms: number) {
  return new Promise((res) => setTimeout(res, ms));
}