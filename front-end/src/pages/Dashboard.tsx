import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import type { Event } from '../types';
import { EventStatus } from '../types';
import { format } from 'date-fns';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [updatingEventId, setUpdatingEventId] = useState<string | null>(null);
  const [deletingEventId, setDeletingEventId] = useState<string | null>(null);
  const [newEvent, setNewEvent] = useState<{
    title: string;
    startTime: string;
    endTime: string;
    status: typeof EventStatus[keyof typeof EventStatus];
  }>({
    title: '',
    startTime: '',
    endTime: '',
    status: EventStatus.BUSY
  });

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const data = await api.getEvents();
      setEvents(data);
    } catch (error) {
      console.error('Failed to fetch events:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCreating) return; 
    
    setIsCreating(true);
    try {
      await api.createEvent(newEvent);
      setShowCreateModal(false);
      setNewEvent({ title: '', startTime: '', endTime: '', status: EventStatus.BUSY });
      await fetchEvents();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to create event');
    } finally {
      setIsCreating(false);
    }
  };

  const handleUpdateStatus = async (eventId: string, newStatus: EventStatus) => {
    if (updatingEventId) return; 
    
    setUpdatingEventId(eventId);
    try {
      await api.updateEvent(eventId, { status: newStatus });
      await fetchEvents();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to update event');
    } finally {
      setUpdatingEventId(null);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    if (deletingEventId) return; 
    
    if (window.confirm('Are you sure you want to delete this event?')) {
      setDeletingEventId(eventId);
      try {
        await api.deleteEvent(eventId);
        await fetchEvents();
      } catch (error: any) {
        alert(error.response?.data?.error || 'Failed to delete event');
      } finally {
        setDeletingEventId(null);
      }
    }
  };

  const getStatusColorClass = (status: EventStatus) => {
    switch (status) {
      case EventStatus.BUSY:
        return 'bg-gray-600';
      case EventStatus.SWAPPABLE:
        return 'bg-blue-600';
      case EventStatus.SWAP_PENDING:
        return 'bg-amber-500';
      default:
        return 'bg-gray-600';
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800">My Calendar</h1>
          <div className="flex flex-wrap items-center gap-2 md:gap-3">
            <span className="text-gray-600 text-sm md:text-base">Hello, {user?.name}!</span>
            <button 
              onClick={() => navigate('/marketplace')}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
            >
              Marketplace
            </button>
            <button 
              onClick={() => navigate('/requests')}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
            >
              Requests
            </button>
            <button 
              onClick={logout}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors"
            >
              Logout
            </button>
          </div>
        </div>

        <button 
          onClick={() => setShowCreateModal(true)}
          className="mb-6 px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all"
        >
          + Create New Event
        </button>

        {loading ? (
          <p className="text-center text-gray-500 mt-12">Loading events...</p>
        ) : events.length === 0 ? (
          <p className="text-center text-gray-500 text-lg mt-12">No events yet. Create your first event!</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {events.map((event) => (
              <div key={event._id} className="bg-white rounded-lg shadow-md p-5 hover:shadow-lg transition-shadow">
                <div className="flex justify-between items-start mb-3">
                  <h3 className="text-lg font-semibold text-gray-800 flex-1 pr-2">{event.title}</h3>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold text-white whitespace-nowrap ${getStatusColorClass(event.status)}`}>
                    {event.status}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mb-4">
                  {format(new Date(event.startTime), 'PPP p')} -{' '}
                  {format(new Date(event.endTime), 'p')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {event.status === EventStatus.BUSY && (
                    <button
                      onClick={() => handleUpdateStatus(event._id, EventStatus.SWAPPABLE)}
                      disabled={updatingEventId === event._id}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed text-white text-sm font-medium rounded transition-colors"
                    >
                      {updatingEventId === event._id ? 'Updating...' : 'Make Swappable'}
                    </button>
                  )}
                  {event.status === EventStatus.SWAPPABLE && (
                    <button
                      onClick={() => handleUpdateStatus(event._id, EventStatus.BUSY)}
                      disabled={updatingEventId === event._id}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed text-white text-sm font-medium rounded transition-colors"
                    >
                      {updatingEventId === event._id ? 'Updating...' : 'Mark as Busy'}
                    </button>
                  )}
                  {event.status !== EventStatus.SWAP_PENDING && (
                    <button
                      onClick={() => handleDeleteEvent(event._id)}
                      disabled={deletingEventId === event._id}
                      className="px-3 py-1.5 bg-red-600 hover:bg-red-700 disabled:bg-red-400 disabled:cursor-not-allowed text-white text-sm font-medium rounded transition-colors"
                    >
                      {deletingEventId === event._id ? 'Deleting...' : 'Delete'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create Event Modal */}
        {showCreateModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
              <h2 className="text-2xl font-bold mb-6 text-gray-800">Create New Event</h2>
              <form onSubmit={handleCreateEvent} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                  <input
                    type="text"
                    value={newEvent.title}
                    onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                    required
                    className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Start Time</label>
                  <input
                    type="datetime-local"
                    value={newEvent.startTime}
                    onChange={(e) => setNewEvent({ ...newEvent, startTime: e.target.value })}
                    required
                    className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">End Time</label>
                  <input
                    type="datetime-local"
                    value={newEvent.endTime}
                    onChange={(e) => setNewEvent({ ...newEvent, endTime: e.target.value })}
                    required
                    className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                  <select
                    value={newEvent.status}
                    onChange={(e) => setNewEvent({ ...newEvent, status: e.target.value as typeof EventStatus[keyof typeof EventStatus] })}
                    className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all outline-none"
                  >
                    <option value={EventStatus.BUSY}>Busy</option>
                    <option value={EventStatus.SWAPPABLE}>Swappable</option>
                  </select>
                </div>
                <div className="flex gap-3 pt-4">
                  <button 
                    type="button" 
                    onClick={() => setShowCreateModal(false)}
                    disabled={isCreating}
                    className="flex-1 px-4 py-2 bg-gray-500 hover:bg-gray-600 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={isCreating}
                    className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-green-400 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors"
                  >
                    {isCreating ? 'Creating...' : 'Create Event'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
