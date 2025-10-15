import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const MachineDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [machine, setMachine] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMachine();
  }, [id]);

  const fetchMachine = async () => {
    try {
      const response = await axios.get(`http://localhost:5000/api/machines/${id}`);
      setMachine(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching machine:', error);
      setLoading(false);
    }
  };

  const handleRent = () => {
    if (!user) {
      navigate('/login');
      return;
    }
    navigate('/contract', { state: { machine } });
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  if (!machine) {
    return <div className="error">Machine not found</div>;
  }

  return (
    <div className="machine-details">
      <div className="container">
        <div className="details-grid">
          <div className="image-section">
            <img src={machine.image} alt={machine.name} />
          </div>
          <div className="info-section">
            <h1>{machine.name}</h1>
            <p className="price">${machine.rentPrice}/day</p>
            <p className="location"><strong>Location:</strong> {machine.location}</p>
            <p className="category"><strong>Category:</strong> {machine.category}</p>
            <p className="description"><strong>Description:</strong> {machine.description}</p>
            <p className="owner"><strong>Owner:</strong> {machine.owner.name}</p>
            <button onClick={handleRent} className="btn btn-primary btn-large">
              Rent This Machine
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MachineDetails;