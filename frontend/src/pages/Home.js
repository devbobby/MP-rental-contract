import React from 'react';
import { Link } from 'react-router-dom';

const Home = () => {
  const sliderImages = [
    '/images/machine1.jpg',
    '/images/machine2.jpg',
    '/images/machine3.jpg'
  ];

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-content">
          <h1>Rent Heavy Machinery Easily</h1>
          <p>Connect with machine owners and rent equipment for your projects</p>
          <Link to="/machinery" className="btn btn-large">
            Browse Machinery
          </Link>
        </div>
      </section>

      <section className="slider">
        <div className="slider-container">
          {sliderImages.map((image, index) => (
            <div key={index} className="slide">
              <img src={image} alt={`Machine ${index + 1}`} />
            </div>
          ))}
        </div>
      </section>

      <section className="features">
        <div className="container">
          <h2>Why Choose Our Platform?</h2>
          <div className="features-grid">
            <div className="feature">
              <h3>Secure Contracts</h3>
              <p>All rental agreements stored on blockchain</p>
            </div>
            <div className="feature">
              <h3>Transparent Pricing</h3>
              <p>No hidden fees or commissions</p>
            </div>
            <div className="feature">
              <h3>Wide Selection</h3>
              <p>Various machinery from trusted owners</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;