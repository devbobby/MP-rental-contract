import React, { useState, useEffect } from 'react';
import axios from 'axios';
import MachineCard from '../components/MachineCard';

const MachineryList = () => {
  const [machines, setMachines] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMachines();
  }, []);

  const fetchMachines = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/machines');
      setMachines(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching machines:', error);
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="machinery-list">
      <div className="container">
        <h1>Available Machinery</h1>
        <div className="machinery-grid">
          {machines.map(machine => (
            <MachineCard key={machine._id} machine={machine} />
          ))}
        </div>
      </div>
    </div>
  );
};

export default MachineryList;