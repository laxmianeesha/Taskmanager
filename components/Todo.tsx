"use client"
import React, { useEffect, useState } from 'react'

interface TodoItem {
  title: string;
  description: string;
  date: string;
  open: boolean;
  repeat: 'none' | 'daily';
  email?: string;
  lastNotifiedDate?: string;
}

function Todo() {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [eventDate, setEventDate] = useState("")
  const [filterDate, setFilterDate] = useState("")
  const [email, setEmail] = useState("")
  const [repeat, setRepeat] = useState<'none' | 'daily'>('none')
  const [todos, setTodos] = useState<TodoItem[]>([])
  const [editIndex, setEditIndex] = useState<number | null>(null)
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default')
  const [emailStatus, setEmailStatus] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const today = new Date().toISOString().slice(0, 10)

  const handleAdd = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (title.trim() === "" || description.trim() === "" || eventDate === "") {
      setFormError("Please choose today or a future date.")
      return
    }

    if (eventDate < today) {
      setFormError("Event date must be today or later.")
      return
    }

    setFormError(null)

    if (editIndex !== null) {
      const updated = [...todos];

      updated[editIndex] = {
        ...updated[editIndex], 
        title,
        description,
        date: eventDate,
        email: email.trim() || undefined,
        repeat,
      };

      setTodos(updated);
      setEditIndex(null);
    } else {
      setTodos([
        ...todos,
        {
          title,
          description,
          date: eventDate,
          open: false,
          repeat,
          email: email.trim() || undefined,
        }
      ]);
    }

    setTitle("");
    setDescription("");
    setEventDate("");
    setEmail("");
    setRepeat('none');
  };

  const handleDelete = (index: number) => {
    const newTodos = todos.filter((_, i) => i !== index);
    setTodos(newTodos);
  };

  const handleEdit = (index: number) => {
    setTitle(todos[index].title);
    setDescription(todos[index].description);
    setEventDate(todos[index].date);
    setEmail(todos[index].email || "");
    setRepeat(todos[index].repeat || "none");
    setEditIndex(index);
  };

  const toggleDescription = (index: number) => {
    const updated = todos.map((todo, i) =>
      i === index ? { ...todo, open: !todo.open } : todo
    );

    setTodos(updated);
  };

  const filteredTodos = todos
    .map((todo, index) => ({ todo, index }))
    .filter(({ todo }) => !filterDate || todo.date === filterDate);

  const showBrowserNotification = (todo: TodoItem) => {
    if (typeof window === "undefined" || !("Notification" in window)) return
    if (notificationPermission !== "granted") return

    new Notification(`Reminder: ${todo.title}`, {
      body: todo.description || `Event on ${todo.date}`,
    })
  }

  const sendEmailNotification = async (todo: TodoItem) => {
    if (!todo.email) return

    try {
      const response = await fetch("/api/send-email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to: todo.email,
          subject: `Reminder: ${todo.title}`,
          text: `${todo.description}\n\nDate: ${todo.date}${todo.repeat === "daily" ? " (daily)" : ""}`,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        setEmailStatus(`Email not sent: ${result.error || response.statusText}`)
        return
      }

      setEmailStatus("Reminder email sent successfully.")
    } catch (error) {
      setEmailStatus("Email service unavailable.")
    }
  }

  useEffect(() => {
    if (typeof window === "undefined") return

    if ("Notification" in window) {
      if (Notification.permission === "default") {
        Notification.requestPermission().then((permission) => {
          setNotificationPermission(permission)
        })
      } else {
        setNotificationPermission(Notification.permission)
      }
    }
  }, [])

  useEffect(() => {
    const storedTodos = localStorage.getItem("todos")

    if (storedTodos) {
      setTodos(JSON.parse(storedTodos))
    }
  }, [])

  useEffect(() => {
    localStorage.setItem("todos", JSON.stringify(todos))
  }, [todos])

  useEffect(() => {
    const notifyDueTodos = async () => {
      if (typeof window === "undefined") return

      const today = new Date().toISOString().slice(0, 10)
      const dueTodos = todos.filter(
        (todo) =>
          (todo.repeat === "daily" || todo.date === today) &&
          todo.lastNotifiedDate !== today
      )

      if (dueTodos.length === 0) return

      const updatedTodos = todos.map((todo) => {
        if (
          (todo.repeat === "daily" || todo.date === today) &&
          todo.lastNotifiedDate !== today
        ) {
          return { ...todo, lastNotifiedDate: today }
        }

        return todo
      })

      setTodos(updatedTodos)

      for (const todo of dueTodos) {
        showBrowserNotification(todo)
        await sendEmailNotification(todo)
      }
    }

    notifyDueTodos()
  }, [todos])

  return (
    <div className="flex justify-center items-center min-h-screen w-full flex-col gap-5 bg-gradient-to-r from-[#ecfdf5] to-[#e0f2fe] p-5">

      <div className="w-[90%] sm:w-[70%] md:w-[500px] p-5 bg-white rounded-xl shadow-lg">

        <h1 className="text-2xl font-bold mb-4">Todo List</h1>

        <form onSubmit={handleAdd}>
          <div className="flex flex-col gap-4">
            <input
              type="date"
              value={eventDate}
              min={today}
              onChange={(e) => setEventDate(e.target.value)}
              className="border p-2 rounded-md"
              aria-label="Event date"
            />

            {formError && (
              <p className="text-sm text-red-600">{formError}</p>
            )}

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder='Enter Project Title'
              className="border p-2 rounded-md"
            />

            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder='Enter Project Description'
              className="border p-2 rounded-md"
            />

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder='Notification email (optional)'
              className="border p-2 rounded-md"
            />

            <select
              value={repeat}
              onChange={(e) => setRepeat(e.target.value as 'none' | 'daily')}
              className="border p-2 rounded-md"
            >
              <option value="none">No repeat</option>
              <option value="daily">Repeat every day</option>
            </select>

            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 bg-blue-500 text-white p-2 rounded-md hover:bg-blue-600 transition"
              >
                {editIndex !== null ? "Update Todo" : "Add Todo"}
              </button>

              {editIndex !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setEditIndex(null)
                    setTitle("")
                    setDescription("")
                    setEventDate("")
                    setEmail("")
                    setRepeat('none')
                  }}
                  className="flex-1 bg-gray-300 text-black p-2 rounded-md hover:bg-gray-400 transition"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        </form>

        <div className="mt-5 flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-gray-700">Filter by date (optional)</label>
            <div className="flex gap-2">
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="border p-2 rounded-md flex-1"
              />
              <button
                type="button"
                onClick={() => setFilterDate("")}
                className="bg-gray-200 text-black px-3 rounded-md hover:bg-gray-300 transition"
              >
                Clear
              </button>
            </div>
          </div>

          {emailStatus && (
            <div className="rounded-md border border-green-300 bg-green-50 p-3 text-sm text-green-800">
              {emailStatus}
            </div>
          )}

          {filteredTodos.length === 0 ? (
            <p className="text-gray-500">No todos found.</p>
          ) : (
            filteredTodos.map(({ todo: item, index }) => (
              <div key={index} className="border p-3 rounded-lg shadow-sm">
                <div className="flex justify-between items-center">
                  <div>
                    <h2
                      onClick={() => toggleDescription(index)}
                      className="font-bold text-lg cursor-pointer"
                    >
                      📌 {item.title}
                    </h2>
                    <p className="text-sm text-gray-500">
                      {item.repeat === 'daily' ? 'Every day' : `Date: ${item.date}`}
                      {item.email ? ` · Email: ${item.email}` : ''}
                    </p>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={() => handleEdit(index)}
                      className="text-blue-500 hover:scale-110 transition"
                    >
                      ✏️
                    </button>
                    <button
                      onClick={() => handleDelete(index)}
                      className="text-red-500 hover:scale-110 transition"
                    >
                      ❌
                    </button>
                  </div>
                </div>

                {item.open && (
                  <div className="mt-3 text-gray-700">
                    <p className="break-words whitespace-pre-wrap max-h-40 overflow-auto">
                      {item.description}
                    </p>
                    <p className="mt-2 text-sm text-gray-500">📅 {item.date}</p>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

export default Todo