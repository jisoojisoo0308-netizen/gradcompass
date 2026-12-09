import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { STORAGE_KEYS } from "../data/storageKeys";
import type {
  Schedule,
  ScheduleType,
  Certificate,
} from "../types";
import {
  todayKST,
  isValidDateString,
  diffDays,
} from "../utils/date";
import { fetchHolidays } from "../utils/holidays";
import type { HolidayResult } from "../utils/holidays";

type FilterType = ScheduleType | "holiday" | "all";

type CalendarSchedule = Schedule & {
  certificateLinked?: boolean;
};

const LABELS: Record<ScheduleType, string> = {
  assignment: "과제",
  exam: "시험",
  other: "기타",
};

const COLORS: Record<ScheduleType, string> = {
  assignment: "#2563eb",
  exam: "#9333ea",
  other: "#16a34a",
};

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

const cardStyle = {
  border: "1px solid #ddd",
  borderRadius: 12,
  padding: 20,
  marginBottom: 20,
};

const fieldStyle = {
  display: "flex",
  flexDirection: "column" as const,
  gap: 6,
};

function makeDate(
  year: number,
  month: number,
  day: number
): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function getDDay(date: string): string {
  const diff = diffDays(todayKST(), date);

  if (diff === 0) return "D-Day";
  if (diff > 0) return `D-${diff}`;

  return `D+${Math.abs(diff)}`;
}

function occursOn(
  item: Schedule,
  date: string
): boolean {
  return (
    item.date <= date &&
    (item.endDate || item.date) >= date
  );
}

function createForm(date: string) {
  return {
    title: "",
    type: "assignment" as ScheduleType,
    date,
    endDate: date,
    allDay: true,
    startTime: "09:00",
    endTime: "10:00",
    subject: "",
    location: "",
    memo: "",
  };
}

export default function CalendarPage() {
  const today = todayKST();

  const [todayYear, todayMonth] =
    today.split("-").map(Number);

  const schedules = useLocalStorage<Schedule[]>(
    STORAGE_KEYS.schedules,
    []
  );

  const certificates = useLocalStorage<Certificate[]>(
    STORAGE_KEYS.certs,
    []
  );

  const [year, setYear] = useState(todayYear);
  const [month, setMonth] = useState(todayMonth);

  const [selectedDate, setSelectedDate] =
    useState(today);

  const [form, setForm] = useState(
    createForm(today)
  );

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [filter, setFilter] =
    useState<FilterType>("all");

  const [search, setSearch] = useState("");
  const [hideCompleted, setHideCompleted] =
    useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [holidayResult, setHolidayResult] =
    useState<HolidayResult | null>(null);

  const [loadingHolidays, setLoadingHolidays] =
    useState(true);

  const [reloadCount, setReloadCount] =
    useState(0);

  // 공휴일 API 연동
  useEffect(() => {
    let cancelled = false;

    setLoadingHolidays(true);
    setHolidayResult(null);

    fetchHolidays(year).then((result) => {
      if (cancelled) return;

      setHolidayResult(result);
      setLoadingHolidays(false);
    });

    return () => {
      cancelled = true;
    };
  }, [year, reloadCount]);

  const holidays = holidayResult?.items ?? [];

  // 자격증 관리 페이지의 시험일 자동 연동
  const certificateSchedules: CalendarSchedule[] =
    certificates.value
      .filter(
        (item) =>
          item.examDate &&
          isValidDateString(item.examDate)
      )
      .map((item) => ({
        id: `certificate-${item.id}`,
        title: `${item.name} 시험`,
        type: "exam",
        date: item.examDate!,
        endDate: item.examDate!,
        allDay: true,
        subject: "자격증",
        done: item.status === "acquired",
        certificateLinked: true,
      }));

  const allSchedules: CalendarSchedule[] = [
    ...schedules.value,
    ...certificateSchedules,
  ];

  const keyword = search.trim().toLowerCase();

  // 일정 검색 및 필터링
  const visibleSchedules = allSchedules.filter(
    (item) => {
      if (filter === "holiday") return false;

      if (
        filter !== "all" &&
        item.type !== filter
      ) {
        return false;
      }

      if (hideCompleted && item.done) {
        return false;
      }

      const text = [
        item.title,
        item.subject,
        item.location,
        item.memo,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return text.includes(keyword);
    }
  );

  const visibleHolidays =
    filter === "all" || filter === "holiday"
      ? holidays.filter((item) =>
          item.name.toLowerCase().includes(keyword)
        )
      : [];

  // 캘린더 날짜 계산
  const firstDay = new Date(
    Date.UTC(year, month - 1, 1)
  ).getUTCDay();

  const daysInMonth = new Date(
    Date.UTC(year, month, 0)
  ).getUTCDate();

  const cellCount =
    Math.ceil((firstDay + daysInMonth) / 7) * 7;

  const calendarCells = Array.from(
    { length: cellCount },
    (_, index) => {
      const day = index - firstDay + 1;

      return day >= 1 && day <= daysInMonth
        ? day
        : null;
    }
  );

  const selectedSchedules =
    visibleSchedules.filter((item) =>
      occursOn(item, selectedDate)
    );

  const selectedHolidays =
    visibleHolidays.filter(
      (item) => item.date === selectedDate
    );

  const upcomingSchedules = visibleSchedules
    .filter(
      (item) =>
        !item.done &&
        (item.endDate || item.date) >= today
    )
    .sort((a, b) =>
      a.date.localeCompare(b.date)
    );

  const overdueSchedules = visibleSchedules
    .filter(
      (item) =>
        !item.done &&
        (item.endDate || item.date) < today
    )
    .sort((a, b) =>
      b.date.localeCompare(a.date)
    );

  const completedCount = allSchedules.filter(
    (item) => item.done
  ).length;

  const monthStart = makeDate(year, month, 1);

  const monthEnd = makeDate(
    year,
    month,
    daysInMonth
  );

  const monthCount = allSchedules.filter(
    (item) =>
      item.date <= monthEnd &&
      (item.endDate || item.date) >= monthStart
  ).length;

  // 날짜 선택
  const selectDate = (value: string) => {
    setSelectedDate(value);

    if (!editingId) {
      setForm((old) => ({
        ...old,
        date: value,
        endDate: value,
      }));
    }
  };

  // 월 이동
  const changeMonth = (amount: number) => {
    const next = new Date(
      Date.UTC(year, month - 1 + amount, 1)
    );

    const y = next.getUTCFullYear();
    const m = next.getUTCMonth() + 1;

    setYear(y);
    setMonth(m);

    selectDate(makeDate(y, m, 1));
  };

  // 오늘로 이동
  const goToday = () => {
    const current = todayKST();

    const [y, m] =
      current.split("-").map(Number);

    setYear(y);
    setMonth(m);
    selectDate(current);
  };

  // 입력 초기화
  const resetForm = (
    date = selectedDate
  ) => {
    setForm(createForm(date));
    setEditingId(null);
    setError("");
  };

  // 일정 등록 및 수정
  const saveSchedule = (e: FormEvent) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!form.title.trim()) {
      setError("일정 제목을 입력해 주세요.");
      return;
    }

    if (
      !isValidDateString(form.date) ||
      !isValidDateString(form.endDate)
    ) {
      setError("올바른 날짜를 입력해 주세요.");
      return;
    }

    if (form.endDate < form.date) {
      setError(
        "종료일은 시작일보다 빠를 수 없습니다."
      );
      return;
    }

    if (!form.allDay) {
      if (!form.startTime || !form.endTime) {
        setError("시작 시간과 종료 시간을 입력해 주세요.");
        return;
      }

      if (
        form.date === form.endDate &&
        form.endTime <= form.startTime
      ) {
        setError(
          "종료 시간은 시작 시간보다 늦어야 합니다."
        );
        return;
      }
    }

    const duplicate = schedules.value.some(
      (item) =>
        item.id !== editingId &&
        item.title.trim() === form.title.trim() &&
        item.type === form.type &&
        item.date === form.date &&
        (item.endDate || item.date) === form.endDate &&
        (item.allDay ?? true) === form.allDay &&
        (form.allDay ||
          (item.startTime === form.startTime &&
            item.endTime === form.endTime)) &&
        (item.subject || "") === form.subject.trim()
    );

    if (duplicate) {
      setError("이미 동일한 일정이 등록되어 있습니다.");
      return;
    }

    const existing = schedules.value.find(
      (item) => item.id === editingId
    );

    const schedule: Schedule = {
      id: editingId ?? crypto.randomUUID(),
      title: form.title.trim(),
      type: form.type,
      date: form.date,
      endDate: form.endDate,
      allDay: form.allDay,
      startTime: form.allDay
        ? undefined
        : form.startTime,
      endTime: form.allDay
        ? undefined
        : form.endTime,
      subject: form.subject.trim() || undefined,
      location: form.location.trim() || undefined,
      memo: form.memo.trim() || undefined,
      done: existing?.done ?? false,
    };

    const next = editingId
      ? schedules.value.map((item) =>
          item.id === editingId
            ? schedule
            : item
        )
      : [...schedules.value, schedule];

    if (!schedules.update(next)) {
      setError("일정을 저장하지 못했습니다.");
      return;
    }

    const [y, m] =
      form.date.split("-").map(Number);

    setYear(y);
    setMonth(m);
    setSelectedDate(form.date);

    setFilter("all");
    setSearch("");
    setHideCompleted(false);

    setMessage(
      editingId
        ? "일정이 수정되었습니다."
        : "일정이 등록되었습니다."
    );

    resetForm(form.date);
  };

  // 일정 수정
  const editSchedule = (item: Schedule) => {
    setEditingId(item.id);

    setForm({
      title: item.title,
      type: item.type,
      date: item.date,
      endDate: item.endDate || item.date,
      allDay: item.allDay ?? true,
      startTime: item.startTime || "09:00",
      endTime: item.endTime || "10:00",
      subject: item.subject || "",
      location: item.location || "",
      memo: item.memo || "",
    });

    const [y, m] =
      item.date.split("-").map(Number);

    setYear(y);
    setMonth(m);
    setSelectedDate(item.date);
    setError("");
    setMessage("");

    document
      .getElementById("schedule-form")
      ?.scrollIntoView({
        behavior: "smooth",
      });
  };

  // 일정 삭제
  const deleteSchedule = (id: string) => {
    if (!window.confirm("이 일정을 삭제할까요?")) {
      return;
    }

    if (
      schedules.update(
        schedules.value.filter(
          (item) => item.id !== id
        )
      )
    ) {
      if (editingId === id) resetForm();

      setError("");
      setMessage("일정이 삭제되었습니다.");
    } else {
      setError("일정을 삭제하지 못했습니다.");
    }
  };

  // 완료 및 완료 취소
  const toggleDone = (id: string) => {
    const ok = schedules.update(
      schedules.value.map((item) =>
        item.id === id
          ? { ...item, done: !item.done }
          : item
      )
    );

    if (!ok) {
      setError("완료 상태를 변경하지 못했습니다.");
    } else {
      setError("");
      setMessage("일정 상태가 변경되었습니다.");
    }
  };

  // 일정 카드
  const renderSchedule = (
    item: CalendarSchedule
  ) => (
    <div
      key={item.id}
      style={{
        border: "1px solid #ddd",
        borderLeft: `5px solid ${
          item.done ? "#9ca3af" : COLORS[item.type]
        }`,
        borderRadius: 8,
        padding: 14,
        marginBottom: 10,
        backgroundColor: item.done
          ? "#f3f4f6"
          : "#fff",
        color: item.done
          ? "#6b7280"
          : "#111827",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          {!item.certificateLinked && (
            <input
              type="checkbox"
              checked={item.done}
              onChange={() => toggleDone(item.id)}
            />
          )}

          <strong
            style={{
              textDecoration: item.done
                ? "line-through"
                : "none",
            }}
          >
            {item.title}
          </strong>
        </label>

        <strong
          style={{
            color: item.done
              ? "#6b7280"
              : COLORS[item.type],
          }}
        >
          {item.done
            ? "완료"
            : item.date <= today &&
                (item.endDate || item.date) > today
            ? "진행 중"
            : getDDay(item.date)}
        </strong>
      </div>

      <p>
        {LABELS[item.type]} · {item.date}

        {item.endDate &&
          item.endDate !== item.date &&
          ` ~ ${item.endDate}`}
      </p>

      <p style={{ fontSize: 14 }}>
        {item.allDay !== false
          ? "종일 일정"
          : `${item.startTime} ~ ${item.endTime}`}
      </p>

      {item.subject && (
        <p>과목: {item.subject}</p>
      )}

      {item.location && (
        <p>장소: {item.location}</p>
      )}

      {item.memo && (
        <p style={{ whiteSpace: "pre-wrap" }}>
          메모: {item.memo}
        </p>
      )}

      {item.certificateLinked ? (
        <div>
          <small>
            자격증 관리에서 자동 연동된 일정입니다.
          </small>

          <p>
            <Link to="/certs">
              자격증 관리에서 수정 →
            </Link>
          </p>
        </div>
      ) : (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <button
            type="button"
            onClick={() => toggleDone(item.id)}
          >
            {item.done ? "완료 취소" : "완료 처리"}
          </button>

          <button
            type="button"
            onClick={() => editSchedule(item)}
          >
            수정
          </button>

          <button
            type="button"
            onClick={() => deleteSchedule(item.id)}
          >
            삭제
          </button>
        </div>
      )}
    </div>
  );

  if (schedules.error || certificates.error) {
    return (
      <div>
        <h2>캘린더 및 일정 관리</h2>
        <p style={{ color: "crimson" }}>
          저장된 데이터를 읽을 수 없습니다.
        </p>
      </div>
    );
  }

  return (
    <div>
      <h2>캘린더 및 일정 관리</h2>

      <p>
        시험, 과제, 학과 행사 및 개인 일정을
        한눈에 관리하세요.
      </p>

      {/* 일정 요약 */}
      <section style={cardStyle}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(120px, 1fr))",
            gap: 12,
          }}
        >
          <div>
            <p>전체 일정</p>
            <h2>{allSchedules.length}개</h2>
          </div>

          <div>
            <p>선택한 달 일정</p>
            <h2>{monthCount}개</h2>
          </div>

          <div>
            <p>미완료 일정</p>
            <h2>
              {allSchedules.length - completedCount}개
            </h2>
          </div>

          <div>
            <p>완료 일정</p>
            <h2>{completedCount}개</h2>
          </div>
        </div>

        <div
          style={{
            height: 10,
            backgroundColor: "#e5e7eb",
            borderRadius: 10,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              backgroundColor: "#16a34a",
              width: `${
                allSchedules.length
                  ? (completedCount /
                      allSchedules.length) * 100
                  : 0
              }%`,
            }}
          />
        </div>

        <p>
          전체 일정 완료율:{" "}
          {allSchedules.length
            ? Math.round(
                (completedCount /
                  allSchedules.length) * 100
              )
            : 0}
          %
        </p>
      </section>

      {/* 검색 및 필터 */}
      <section style={cardStyle}>
        <h3>일정 검색 및 필터</h3>

        <input
          value={search}
          placeholder="제목, 과목, 장소, 메모 검색"
          onChange={(e) =>
            setSearch(e.target.value)
          }
          style={{
            width: "100%",
            boxSizing: "border-box",
            marginBottom: 12,
          }}
        />

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
            marginBottom: 15,
          }}
        >
          {(
            [
              ["all", "전체", "#334155"],
              ["exam", "시험", "#9333ea"],
              ["assignment", "과제", "#2563eb"],
              ["holiday", "공휴일", "#dc2626"],
              ["other", "기타", "#16a34a"],
            ] as const
          ).map(([value, label, color]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              style={{
                backgroundColor:
                  filter === value ? color : "#fff",
                color:
                  filter === value ? "#fff" : color,
                border: `1px solid ${color}`,
                borderRadius: 20,
                padding: "8px 16px",
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <label>
          <input
            type="checkbox"
            checked={hideCompleted}
            onChange={(e) =>
              setHideCompleted(e.target.checked)
            }
          />
          {" "}완료된 일정 숨기기
        </label>
      </section>

      {/* 캘린더 */}
      <section style={cardStyle}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
            marginBottom: 15,
          }}
        >
          <button
            onClick={() => changeMonth(-1)}
          >
            ◀ 이전 달
          </button>

          <h2>{year}년 {month}월</h2>

          <button
            onClick={() => changeMonth(1)}
          >
            다음 달 ▶
          </button>

          <button onClick={goToday}>
            오늘
          </button>
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 15,
            fontSize: 13,
            marginBottom: 15,
          }}
        >
          <span style={{ color: "#9333ea" }}>
            ● 시험
          </span>

          <span style={{ color: "#2563eb" }}>
            ● 과제
          </span>

          <span style={{ color: "#dc2626" }}>
            ● 공휴일
          </span>

          <span style={{ color: "#16a34a" }}>
            ● 기타
          </span>

          <span style={{ color: "#9ca3af" }}>
            ● 완료
          </span>
        </div>

        <div style={{ overflowX: "auto" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(7, minmax(0, 1fr))",
              minWidth: 560,
              gap: 4,
            }}
          >
            {WEEKDAYS.map((day, index) => (
              <div
                key={day}
                style={{
                  textAlign: "center",
                  padding: 10,
                  fontWeight: "bold",
                  color:
                    index === 0
                      ? "#dc2626"
                      : index === 6
                      ? "#2563eb"
                      : "inherit",
                }}
              >
                {day}
              </div>
            ))}

            {calendarCells.map((day, index) => {
              if (day === null) {
                return (
                  <div
                    key={`empty-${index}`}
                    style={{
                      minHeight: 110,
                      backgroundColor: "#f8fafc",
                      borderRadius: 6,
                    }}
                  />
                );
              }

              const cellDate = makeDate(
                year,
                month,
                day
              );

              const daySchedules =
                visibleSchedules.filter((item) =>
                  occursOn(item, cellDate)
                );

              const dayHolidays =
                visibleHolidays.filter(
                  (item) => item.date === cellDate
                );

              const isToday = cellDate === today;

              const isSelected =
                cellDate === selectedDate;

              return (
                <button
                  key={cellDate}
                  type="button"
                  onClick={() =>
                    selectDate(cellDate)
                  }
                  style={{
                    minHeight: 110,
                    padding: 7,
                    border: isSelected
                      ? "2px solid #2563eb"
                      : "1px solid #ddd",
                    borderRadius: 6,
                    backgroundColor: isToday
                      ? "#eff6ff"
                      : "#fff",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "stretch",
                    justifyContent: "flex-start",
                    gap: 4,
                    textAlign: "left",
                    overflow: "hidden",
                    color: "#111827",
                  }}
                >
                  <strong
                    style={{
                      color:
                        index % 7 === 0 ||
                        dayHolidays.length > 0
                          ? "#dc2626"
                          : index % 7 === 6
                          ? "#2563eb"
                          : "#111827",
                    }}
                  >
                    {day}
                    {isToday && <small> 오늘</small>}
                  </strong>

                  {dayHolidays.map((item, i) => (
                    <small
                      key={`${item.date}-${i}`}
                      style={{
                        backgroundColor: "#fee2e2",
                        color: "#dc2626",
                        borderRadius: 4,
                        padding: "2px 4px",
                        fontSize: 11,
                        overflowWrap: "anywhere",
                      }}
                    >
                      {item.name}
                    </small>
                  ))}

                  {daySchedules
                    .slice(0, 3)
                    .map((item) => (
                      <small
                        key={item.id}
                        title={item.title}
                        style={{
                          backgroundColor: item.done
                            ? "#9ca3af"
                            : COLORS[item.type],
                          color: "#fff",
                          borderRadius: 4,
                          padding: "2px 4px",
                          fontSize: 11,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          textDecoration: item.done
                            ? "line-through"
                            : "none",
                        }}
                      >
                        {item.done ? "✓ " : ""}
                        {item.title}
                      </small>
                    ))}

                  {daySchedules.length > 3 && (
                    <small>
                      +{daySchedules.length - 3}개
                    </small>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 공휴일 API 상태 */}
        <div
          style={{
            marginTop: 15,
            fontSize: 13,
            color: "#666",
          }}
        >
          {loadingHolidays ? (
            <p>공휴일 정보를 불러오는 중입니다.</p>
          ) : (
            <>
              <p>공휴일 출처: Nager.Date API</p>

              {holidayResult?.source === "api" && (
                <p>외부 API 연동 완료</p>
              )}

              {holidayResult?.source === "cache" && (
                <p>저장된 공휴일 데이터 사용 중</p>
              )}

              {holidayResult?.message && (
                <p style={{ color: "#b45309" }}>
                  {holidayResult.message}
                </p>
              )}

              {(holidayResult?.source === "error" ||
                holidayResult?.source === "stale") && (
                <button
                  onClick={() =>
                    setReloadCount((n) => n + 1)
                  }
                >
                  공휴일 다시 불러오기
                </button>
              )}
            </>
          )}
        </div>
      </section>

      {/* 선택 날짜의 일정 */}
      <section style={cardStyle}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <h3>{selectedDate} 일정</h3>

          <button
            onClick={() => {
              resetForm(selectedDate);

              document
                .getElementById("schedule-form")
                ?.scrollIntoView({
                  behavior: "smooth",
                });
            }}
          >
            + 일정 추가
          </button>
        </div>

        {selectedHolidays.map((item, i) => (
          <p
            key={i}
            style={{ color: "#dc2626" }}
          >
            ● {item.name}
          </p>
        ))}

        {selectedSchedules.length === 0 ? (
          <p>표시할 개인 일정이 없습니다.</p>
        ) : (
          selectedSchedules.map(renderSchedule)
        )}
      </section>

      {/* 일정 등록 폼 */}
      <section
        id="schedule-form"
        style={cardStyle}
      >
        <h3>
          {editingId ? "일정 수정" : "새 일정 등록"}
        </h3>

        <form
          onSubmit={saveSchedule}
          style={{
            display: "grid",
            gap: 14,
            maxWidth: 600,
          }}
        >
          <label style={fieldStyle}>
            일정 제목

            <input
              value={form.title}
              maxLength={100}
              placeholder="일정 제목을 입력하세요."
              onChange={(e) =>
                setForm({
                  ...form,
                  title: e.target.value,
                })
              }
            />
          </label>

          <label style={fieldStyle}>
            카테고리

            <select
              value={form.type}
              onChange={(e) =>
                setForm({
                  ...form,
                  type: e.target.value as ScheduleType,
                })
              }
            >
              <option value="exam">시험</option>
              <option value="assignment">과제</option>
              <option value="other">기타</option>
            </select>
          </label>

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(150px, 1fr))",
              gap: 12,
            }}
          >
            <label style={fieldStyle}>
              시작일

              <input
                type="date"
                value={form.date}
                onChange={(e) => {
                  const value = e.target.value;

                  setForm({
                    ...form,
                    date: value,
                    endDate:
                      form.endDate < value
                        ? value
                        : form.endDate,
                  });
                }}
              />
            </label>

            <label style={fieldStyle}>
              종료일

              <input
                type="date"
                min={form.date}
                value={form.endDate}
                onChange={(e) =>
                  setForm({
                    ...form,
                    endDate: e.target.value,
                  })
                }
              />
            </label>
          </div>

          <label>
            <input
              type="checkbox"
              checked={form.allDay}
              onChange={(e) =>
                setForm({
                  ...form,
                  allDay: e.target.checked,
                })
              }
            />
            {" "}종일 일정
          </label>

          {!form.allDay && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(130px, 1fr))",
                gap: 12,
              }}
            >
              <label style={fieldStyle}>
                시작 시간

                <input
                  type="time"
                  value={form.startTime}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      startTime: e.target.value,
                    })
                  }
                />
              </label>

              <label style={fieldStyle}>
                종료 시간

                <input
                  type="time"
                  value={form.endTime}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      endTime: e.target.value,
                    })
                  }
                />
              </label>
            </div>
          )}

          <label style={fieldStyle}>
            과목명 (선택)

            <input
              value={form.subject}
              maxLength={100}
              placeholder="관련 과목명"
              onChange={(e) =>
                setForm({
                  ...form,
                  subject: e.target.value,
                })
              }
            />
          </label>

          <label style={fieldStyle}>
            장소 (선택)

            <input
              value={form.location}
              maxLength={200}
              placeholder="강의실, 시험장, 약속 장소 등"
              onChange={(e) =>
                setForm({
                  ...form,
                  location: e.target.value,
                })
              }
            />
          </label>

          <label style={fieldStyle}>
            메모 (선택)

            <textarea
              rows={4}
              maxLength={1000}
              value={form.memo}
              placeholder="준비물이나 상세 내용을 기록하세요."
              onChange={(e) =>
                setForm({
                  ...form,
                  memo: e.target.value,
                })
              }
            />
          </label>

          <button type="submit">
            {editingId
              ? "수정 내용 저장"
              : "일정 등록"}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={() => {
                resetForm();
                setMessage("");
              }}
            >
              수정 취소
            </button>
          )}

          {error && (
            <p style={{ color: "crimson" }}>
              {error}
            </p>
          )}

          {message && (
            <p style={{ color: "#15803d" }}>
              {message}
            </p>
          )}
        </form>
      </section>

      {/* 다가오는 일정 */}
      <section style={cardStyle}>
        <h3>
          다가오는 일정 ({upcomingSchedules.length}개)
        </h3>

        {upcomingSchedules.length === 0 ? (
          <p>다가오는 일정이 없습니다.</p>
        ) : (
          upcomingSchedules.map(renderSchedule)
        )}
      </section>

      {/* 기한이 지난 일정 */}
      <section style={cardStyle}>
        <h3 style={{ color: "#dc2626" }}>
          기한이 지난 미완료 일정
          {" "}({overdueSchedules.length}개)
        </h3>

        {overdueSchedules.length === 0 ? (
          <p>기한이 지난 미완료 일정이 없습니다.</p>
        ) : (
          overdueSchedules.map(renderSchedule)
        )}
      </section>

      {/* 전체 일정 */}
      <section style={cardStyle}>
        <h3>
          전체 일정 관리 ({visibleSchedules.length}개)
        </h3>

        {visibleSchedules.length === 0 ? (
          <p>표시할 일정이 없습니다.</p>
        ) : (
          [...visibleSchedules]
            .sort((a, b) =>
              a.date.localeCompare(b.date)
            )
            .map(renderSchedule)
        )}
      </section>

      <p style={{ color: "#666", fontSize: 13 }}>
        ※ 공휴일은 외부 API에서 제공됩니다.
        임시공휴일 등의 반영 시점에 따라
        실제 공휴일과 차이가 있을 수 있습니다.
      </p>

      <p style={{ color: "#666", fontSize: 13 }}>
        ※ 자격증 시험 일정은 자격증 관리 페이지와
        자동 연동되며, 자격증 취득 상태에 따라
        완료 여부가 표시됩니다.
      </p>
    </div>
  );
}